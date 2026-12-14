import GameKit
import UIKit
import os

/// Game Center for the page. Which leaderboards and achievements there are, and when something is sent, is the
/// page's business (web/src/gamecenter.js; the IDs are created in App Store Connect, docs/plans/game-center.md);
/// this only signs the player in, passes on what the page sends and shows Game Center when asked.
///
/// The sign-in runs at launch. If Game Center wants to show its sign-in sheet, the sheet is kept and not put
/// over the game: it comes up when the player taps the cup on the stats' screen. Once he is signed in, the page
/// is told so along with his scores on the app's leaderboards (so a new phone has his best height), and it sends
/// everything it has again; what Game Center has already of the achievements is left out here, so a banner
/// comes only for what is new. While he is not signed in, whatever the page sends is dropped.
final class GameCenter {
    private let log = Logger(subsystem: Bundle.main.bundleIdentifier ?? "SirBouncealot", category: "gamecenter")
    private var signIn: UIViewController?          // the sheet Game Center wants to show, kept for the player's tap
    private var known: [String: Double] = [:]      // the achievements' percent as Game Center has them
    /// What the page is told (window.__native.gc at load, window.__nativeGC(...) when it changes):
    /// available (signed in, or a sign-in to show), signedIn, best ({ leaderboard ID: his score on it }).
    private(set) var state: [String: Any] = ["available": false, "signedIn": false]
    var onChange: (([String: Any]) -> Void)?
    var presenter: () -> UIViewController? = { nil }

    private var signedIn: Bool { GKLocalPlayer.local.isAuthenticated }

    func authenticate() {
        GKLocalPlayer.local.authenticateHandler = { [weak self] controller, error in
            DispatchQueue.main.async { self?.authenticated(controller, error) }
        }
    }

    private func authenticated(_ controller: UIViewController?, _ error: Error?) {
        if let controller {
            signIn = controller
            publish(["available": true, "signedIn": false])
            return
        }
        signIn = nil
        guard signedIn else {
            // turned down, restricted, or no network: no Game Center on this launch (Settings can sign in)
            if let error { log.info("not signed in: \(error.localizedDescription, privacy: .public)") }
            publish(["available": false, "signedIn": false])
            return
        }
        GKAchievement.loadAchievements { [weak self] achievements, _ in
            DispatchQueue.main.async {
                guard let self else { return }
                for a in achievements ?? [] { self.known[a.identifier] = a.percentComplete }
                self.loadBests { best in self.publish(["available": true, "signedIn": true, "best": best]) }
            }
        }
    }

    /// His score on each of the app's leaderboards, by ID (none where he has none).
    private func loadBests(_ done: @escaping ([String: Int]) -> Void) {
        final class Found { var best: [String: Int] = [:] }      // (filled on the main queue, one board after another)
        GKLeaderboard.loadLeaderboards(IDs: nil) { [weak self] boards, error in
            DispatchQueue.main.async {
                if let error { self?.log.error("leaderboards: \(error.localizedDescription, privacy: .public)") }
                let found = Found(), group = DispatchGroup()
                for board in boards ?? [] {
                    group.enter()
                    board.loadEntries(for: [GKLocalPlayer.local], timeScope: .allTime) { local, _, _ in
                        DispatchQueue.main.async {
                            if let local { found.best[board.baseLeaderboardID] = local.score }
                            group.leave()
                        }
                    }
                }
                group.notify(queue: .main) { done(found.best) }
            }
        }
    }

    private func publish(_ next: [String: Any]) {
        state = next
        onChange?(next)
    }

    // MARK: what the page sends

    func submit(board: String, value: Int) {
        guard signedIn, !board.isEmpty, value > 0 else { return }
        GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [board]) { [weak self] error in
            if let error { DispatchQueue.main.async { self?.log.error("score \(board, privacy: .public): \(error.localizedDescription, privacy: .public)") } }
        }
    }

    func report(achievement id: String, percent: Double) {
        let percent = min(100, max(0, percent))
        guard signedIn, !id.isEmpty, percent > (known[id] ?? 0) else { return }
        let was = known[id]
        known[id] = percent
        let achievement = GKAchievement(identifier: id)
        achievement.percentComplete = percent
        achievement.showsCompletionBanner = true
        GKAchievement.report([achievement]) { [weak self] error in
            guard let error else { return }
            DispatchQueue.main.async {
                guard let self else { return }
                self.known[id] = was      // (sent again with the next sign-in, or the next time it grows)
                self.log.error("achievement \(id, privacy: .public): \(error.localizedDescription, privacy: .public)")
            }
        }
    }

    /// The cup on the stats' screen: Game Center's dashboard, or its sign-in if he is not signed in.
    func open() {
        if signedIn {
            GKAccessPoint.shared.trigger(state: .dashboard) {}
        } else if let sheet = signIn, let top = presenter(), top.presentedViewController == nil {
            top.present(sheet, animated: true)
        }
    }
}
