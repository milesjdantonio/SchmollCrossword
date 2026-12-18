"""Turns the frames ultimates-video.mjs filmed into one video, plus a contents list.
   python ultimates-video.py <out folder> <ffmpeg exe> <result .mp4>
   The video: a contact reel (all the ultimates at once, 4 x 4), then each ultimate on its own."""
import json, os, subprocess, sys
out, ffmpeg, result = sys.argv[1:4]
meta = json.load(open(os.path.join(out, "ultimates.json"), encoding="utf-8"))
clips = [c for c in meta["clips"] if c["called"] and os.path.isdir(os.path.join(out, "frames", c["world"]))]
os.makedirs(os.path.join(out, "clips"), exist_ok=True)
def run(args):
    r = subprocess.run([ffmpeg, "-y", "-loglevel", "error"] + args, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-800:])
paths = []
for c in clips:
    p = os.path.join(out, "clips", c["world"] + ".mp4"); paths.append(p)
    run(["-f", "concat", "-safe", "0", "-i", os.path.join(out, "frames", c["world"], "frames.txt"), "-vf", "scale=1920:1080:flags=lanczos,fps=30", "-t", str(c.get("seconds", meta["seconds"])), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", p])
# the contact reel: every clip at once in a grid
cols = 4; rows = (len(paths) + cols - 1) // cols
ins = []; filt = []
for i, p in enumerate(paths):
    ins += ["-i", p]; filt.append(f"[{i}:v]scale=480:270[v{i}]")
layout = "|".join(f"{(i % cols) * 480}_{(i // cols) * 270}" for i in range(len(paths)))
filt.append("".join(f"[v{i}]" for i in range(len(paths))) + f"xstack=inputs={len(paths)}:layout={layout}:fill=black[o]")
contact = os.path.join(out, "clips", "_contact.mp4")
run(ins + ["-filter_complex", ";".join(filt), "-map", "[o]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", contact])
lst = os.path.join(out, "clips", "list.txt")
with open(lst, "w") as f:
    for p in [contact] + paths: f.write("file '" + p.replace("\\", "/") + "'\n")
run(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", result])
# the contents list: when each ultimate starts
def stamp(t): t = int(round(t)); return f"{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}"
d = lambda p: float(subprocess.run([ffmpeg, "-i", p], capture_output=True, text=True).stderr.split("Duration: ")[1].split(",")[0].split(":")[2]) + 60 * float(subprocess.run([ffmpeg, "-i", p], capture_output=True, text=True).stderr.split("Duration: ")[1].split(",")[0].split(":")[1])
t = d(contact); lines = [f"{len(clips) + 1} clips", "", f"{stamp(0)}  Contact reel · all {len(clips)} ultimates at once", ""]
for c, p in zip(clips, paths):
    lines.append(f"{stamp(t)}  {c['boss']} · {c['name']}"); t += d(p)
open(os.path.splitext(result)[0] + "-contents.txt", "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("wrote", result)
