// The new frontend's way in. The game's page still loads the scripts in web/js that haven't been rewritten; each
// rewritten one is replaced here by a module with the same name and methods (listed in scripts/page.mjs PORTED).
// This runs before the old scripts, so nothing here may use them yet: only once they call in.
import { account, startAccount } from "./features/account/Account";
import { friends, startFriends } from "./features/account/FriendsCard";
import { maker } from "./features/builder/Builder";
import { archive } from "./features/archive/Archive";
import { statsPage } from "./features/stats/Stats";
import { legal } from "./features/legal/Legal";
import { startApp } from "./app/app";
import { startPuzzleScreen } from "./game/game";
import { startPixiIfWanted } from "./rendering/particles/switch";
import * as effects from "@translated/effects";
import * as score from "./game/score";
import { quests, startQuests } from "./game/quests";
import { changelog, startChangelog } from "./features/changelog/changelog";
import { credits, startCredits } from "./features/credits/Credits";
import { leaderboard, startLeaderboard } from "./features/leaderboard/leaderboard";
import { howto, startHowTo } from "./features/howto/howto";
import { hero } from "./features/hero/hero";

Object.assign(window, { Archive: archive, StatsPage: statsPage, Maker: maker, Friends: friends, Account: account, Legal: legal, Quests: quests, Changelog: changelog, Credits: credits, Leaderboard: leaderboard, HowTo: howto, Hero: hero });
// the old scripts call these by name
Object.assign(window, score);
startFriends();
startAccount();
// started from a one-line script where each old file was (scripts/page.mjs SLOTS), so listeners keep their order
Object.assign(window, { __slots: { game: startPuzzleScreen, quests: startQuests, app: startApp,
  leaderboard: startLeaderboard, howto: startHowTo, credits: startCredits, changelog: startChangelog,
  ...effects } });
startPixiIfWanted();
