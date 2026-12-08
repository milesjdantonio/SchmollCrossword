import { Link } from "react-router-dom";
import { load } from "../domain/storage";
import { dailyScoresSchema } from "../domain/scores";
import { localDate } from "../api/client";
import { useSettings } from "../stores/settings";

const LEVELS = ["easy", "medium", "hard", "challenge"] as const;

export default function Home() {
  const scores = load("dailyScores", dailyScoresSchema);
  const today = localDate().replace(/-/g, "");
  const preferred = useSettings((s) => s.settings.difficulty);
  return (
    <main className="card home">
      <h1>Schmoll Crossword</h1>
      <p className="eyebrow">Today's daily</p>
      <div className="levels">
        {LEVELS.map((d) => {
          const s = scores[`${today}-${d}`];
          return (
            <Link key={d} to={`/play/${d}`} className={`btn${d === preferred ? " primary" : ""}`}>
              {d[0].toUpperCase() + d.slice(1)}{s ? (s.surrendered ? " ✗" : ` ✓ ${s.points}`) : ""}
            </Link>
          );
        })}
      </div>
      <Link to="/settings" className="btn small">Settings</Link>
    </main>
  );
}
