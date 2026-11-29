#!/usr/bin/env python3
"""Background loop: refresh status.json and, if a token is present, push it.

Safe to restart: a pid/lock file prevents two copies. The start script
(status_start.sh) stops a stale process first.

Never prints GITHUB_PAGES_TOKEN or remotes that contain it.
"""
from __future__ import annotations

import os
import subprocess
import sys
import time
import traceback
from pathlib import Path

ROOT = Path('/workspace/bot-office')
SRC = ROOT / 'src'
LOGS = ROOT / 'logs'
PID = LOGS / 'status.pid'
LOCK = LOGS / 'status.lock'
LOG = LOGS / 'status.log'
INTERVAL = 180  # seconds, "every few minutes"
REMOTE = 'https://github.com/armatmm-bit/bot-office.git'
BRANCH = 'main'

sys.path.insert(0, str(SRC))
import update_status  # noqa: E402


def log(msg):
    LOGS.mkdir(exist_ok=True)
    line = time.strftime('%Y-%m-%d %H:%M:%S') + ' ' + msg
    with LOG.open('a') as f:
        f.write(line + '\n')
    print(line, flush=True)


def sanitize(s: str) -> str:
    tok = os.environ.get('GITHUB_PAGES_TOKEN') or ''
    if tok:
        s = s.replace(tok, '***')
        s = s.replace('x-access-token:***', '***')
    return s


def already_running():
    if not PID.is_file():
        return False
    try:
        pid = int(PID.read_text().strip())
    except Exception:
        return False
    if pid == os.getpid():
        return False
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def git(args, env=None, cwd=ROOT):
    r = subprocess.run(
        ['git'] + args,
        cwd=str(cwd),
        env=env,
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        err = sanitize((r.stderr or '') + '\n' + (r.stdout or ''))
        raise RuntimeError(f'git {args[0]} failed: {err[-800:]}')
    return r.stdout


def push_if_needed():
    token = os.environ.get('GITHUB_PAGES_TOKEN')
    if not token:
        log('no GITHUB_PAGES_TOKEN in environment — wrote status.json locally, skip push')
        return
    if not (ROOT / '.git').is_dir():
        log('not a git checkout, skip push')
        return
    git(['add', 'status.json'])
    # skip if nothing changed
    st = git(['status', '--porcelain', 'status.json'])
    if not st.strip():
        log('status.json unchanged, skip push')
        return
    git(['-c', 'user.name=bot-office-status', '-c', 'user.email=status@local',
         'commit', '-m', 'chore: update status.json'])
    env = os.environ.copy()
    env['GIT_TERMINAL_PROMPT'] = '0'
    env['GIT_ASKPASS'] = str(SRC / 'git-askpass.sh')
    env['GCM_INTERACTIVE'] = 'never'
    git(['push', 'origin', BRANCH], env=env)
    log('pushed status.json to origin/' + BRANCH)


def loop():
    LOGS.mkdir(exist_ok=True)
    if already_running():
        log(f'already running (pid {PID.read_text().strip()}), exit')
        return
    PID.write_text(str(os.getpid()) + '\n')
    log(f'status loop started pid={os.getpid()} interval={INTERVAL}s')
    try:
        while True:
            try:
                data, w, n = update_status.build()
                log(f'refreshed {n} agents, {w} working, {data["updated_at"]}')
                push_if_needed()
            except Exception as e:
                log('error: ' + sanitize(str(e)))
                log(sanitize(traceback.format_exc()[-1500:]))
            time.sleep(INTERVAL)
    finally:
        try:
            if PID.is_file() and PID.read_text().strip() == str(os.getpid()):
                PID.unlink()
        except Exception:
            pass
        log('status loop stopped')


if __name__ == '__main__':
    loop()
