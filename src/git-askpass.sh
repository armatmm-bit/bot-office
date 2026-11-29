#!/bin/sh
# Prints git credentials from the environment. Never logs the token.
case "$1" in
  *Username*) printf '%s\n' "x-access-token" ;;
  *Password*) printf '%s\n' "$GITHUB_PAGES_TOKEN" ;;
  *) printf '%s\n' "$GITHUB_PAGES_TOKEN" ;;
esac
