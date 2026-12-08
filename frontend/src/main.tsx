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
import { startPixiIfWanted } from "./rendering/particles/switch";
import * as score from "./game/score";
import { quests, startQuests } from "./game/quests";
import { changelog, startChangelog } from "./features/changelog/changelog";
import { credits, startCredits } from "./features/credits/Credits";
import { leaderboard, startLeaderboard } from "./features/leaderboard/leaderboard";
import { howto, startHowTo } from "./features/howto/howto";

Object.assign(window, { Archive: archive, StatsPage: statsPage, Maker: maker, Friends: friends, Account: account, Legal: legal, Quests: quests, Changelog: changelog, Credits: credits, Leaderboard: leaderboard, HowTo: howto });
// the old scripts call these by name
Object.assign(window, score);
startFriends();
startAccount();
startCredits();
startLeaderboard();
startHowTo();
// once the old scripts have run, and with them the event bus
addEventListener("DOMContentLoaded", startQuests);
addEventListener("DOMContentLoaded", startChangelog);
// Home, Settings, the top bar and screen switching, as the last old script used to start them
addEventListener("DOMContentLoaded", () => Object.assign(window, { App: startApp() }));
startPixiIfWanted();
