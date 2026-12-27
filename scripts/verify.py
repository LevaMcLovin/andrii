#!/usr/bin/env python3
"""Repeatable v24 release checks. Requires Node, Python and Playwright."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]


def run(*args,engine=None):
    env=os.environ.copy()
    env.update(PYTHONDONTWRITEBYTECODE="1",PYTHONPATH=str(ROOT/"tests"))
    if engine:env["BROWSER"]=engine
    print("\n+",engine or "",*args,flush=True)
    subprocess.run(args,cwd=ROOT,env=env,check=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine",choices=("chromium","webkit","firefox"),action="append",
                        help="Repeat to select multiple engines. Default runs all three.")
    parser.add_argument("--v23",type=Path,help="Optional original v23 index.html")
    args=parser.parse_args()
    engines=args.engine or ["chromium","firefox","webkit"]
    for module in sorted((ROOT/"app").glob("*.js")):
        run("node","--check",str(module.relative_to(ROOT)))
    run("node","--test","tests/beacons.test.cjs")
    run(sys.executable,"scripts/portable.py")
    compare=["--v23",str(args.v23.resolve())] if args.v23 else []
    run(sys.executable,"tests/assets.py",*compare,engine=engines[0])
    for engine in engines:
        run(sys.executable,"-m","unittest","-v","browser","games",engine=engine)
        run(sys.executable,"tests/layout.py",engine=engine)
        run(sys.executable,"tests/dialogs.py",engine=engine)
        run(sys.executable,"tests/portable.py",engine=engine)
    if os.environ.get("AXE_PATH") and "chromium" in engines:
        run(sys.executable,"tests/a11y.py",engine="chromium")
    else:
        print("Additional axe-core check skipped. Set AXE_PATH and include Chromium.")
    print("Requested checks passed.",flush=True)


if __name__=="__main__":
    main()
