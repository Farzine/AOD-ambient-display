#!/bin/sh
# Rebuilds build/AmbientDisplay.scr. Needs mingw-w64. The built file is kept in build/, so this is only needed after changing native/.
set -e
cd "$(dirname "$0")/../native"
x86_64-w64-mingw32-windres scr.rc -O coff -o /tmp/scr.res
x86_64-w64-mingw32-gcc -O2 -Wall -s -municode -mwindows -static -o ../build/AmbientDisplay.scr scr.c /tmp/scr.res -lgdi32 -luser32
