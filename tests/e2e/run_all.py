"""Run the complete Playwright E2E, sync/account, flows, and a11y test suites."""

import subprocess
import sys
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SUITES = [
    "test_watchlist.py",
    "test_sync_and_account.py",
    "test_flows_and_perf.py",
    "test_a11y.py",
    "test_visual_regression.py",
]


def main():
    for name in SUITES:
        path = os.path.join(HERE, name)
        print(f"=== Running {name} ===")
        subprocess.run([sys.executable, "-u", path], check=True)
    print("\nALL E2E SUITES PASSED!")


if __name__ == "__main__":
    main()
