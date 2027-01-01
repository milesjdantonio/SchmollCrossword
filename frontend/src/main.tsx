// The new frontend's way in. The game's page still loads the scripts in web/js that haven't been rewritten; each
// rewritten one is replaced here by a module with the same name and methods (listed in scripts/page.mjs PORTED).
// This runs before the old scripts, so nothing here may use them yet: only once they call in.
import { account, startAccount } from "./features/account/Account";
import { friends, startFriends } from "./features/account/FriendsCard";
import { startSaving } from "./features/account/saving";
import { maker } from "./features/builder/Builder";
import { archive } from "./features/archive/Archive";
import { statsPage } from "./features/stats/Stats";
import { leaderboardPage } from "./features/leaderboard/LeaderboardPage";
import { legal } from "./features/legal/Legal";
import { startApp } from "./app/app";
import { startPuzzleScreen } from "./game/game";
import { startCampaign } from "@translated/campaign";
import { BossLooks, Companions, Cosmetics, AtlasMap, AtlasView, CoverArt, Lairs, startBosses, startGlyphs, startJourney, startMateLooks, scenes } from "@translated/art";
import * as effects from "@translated/effects";
import { Ultimates } from "./ultimate/list";
import * as core from "@translated/core";
import * as score from "./game/score";
import { iconActs } from "./rewards/icon-acts";
import { iconModels, press } from "./rewards/press";
import { winStage } from "./rewards/win-stage";
import { trailStage } from "./rewards/trail-stage";
import { quests, startQuests } from "./game/quests";
import { changelog, startChangelog } from "./features/changelog/changelog";
import { credits, startCredits } from "./features/credits/Credits";
import { leaderboard, startLeaderboard } from "./features/leaderboard/leaderboard";
import { howto, startHowTo } from "./features/howto/howto";
import { hero } from "./features/hero/hero";
import { withMenu } from "./features/collection/Menu";
import { startBackend } from "./core/backend";
import { startDevice } from "./features/device";
import { startVisits } from "./features/visits";
import { startCrashes } from "./features/crashes";
import { startPuppets } from "./effects/puppets";

Object.assign(window, { Archive: archive, StatsPage: statsPage, LeaderboardPage: leaderboardPage, Maker: maker, Friends: friends, Account: account, Legal: legal, Quests: quests, Changelog: changelog, Credits: credits, Leaderboard: leaderboard, HowTo: howto, Hero: hero,
  IconActs: iconActs, IconModels: iconModels, Press: press, WinStage: winStage, TrailStage: trailStage, Ultimates, Lairs, BossLooks, Companions, CoverArt, Cosmetics, AtlasMap, AtlasView });
// the world backgrounds, under the names the world scripts use
Object.assign(window, scenes);
// the old scripts call these by name
Object.assign(window, score);
startCrashes();
startVisits();
startDevice();
// every request to the server now tells the player when the server is still waking up (core/backend.ts)
startBackend();
startPuppets();
startFriends();
startSaving();
startAccount();
// started from a one-line script where each old file was (scripts/page.mjs SLOTS), so listeners keep their order
Object.assign(window, { __slots: { glyphs: startGlyphs, bosses: startBosses, mateLooks: startMateLooks, game: startPuzzleScreen, campaign: startCampaign, journey: startJourney, quests: startQuests, app: startApp,
  leaderboard: startLeaderboard, howto: startHowTo, credits: startCredits, changelog: startChangelog,
  ...core, ...effects,
  // the collection, with its menu drawn by React
  startCollection: () => withMenu(core.startCollection()) } });
