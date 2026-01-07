#!/usr/bin/env python3
import sys
import json
import struct
import os
import socket
import select
import subprocess
import time

def run_cmd(args):
    try:
        subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception:
        pass

def get_active_window_id():
    try:
        return subprocess.run(["xdotool", "getactivewindow"], capture_output=True, text=True).stdout.strip()
    except:
        return None

def force_unlock_and_move(coords):
    try:
        time.sleep(0.1)
        wid = get_active_window_id()
        if not wid: return

        run_cmd(["wmctrl", "-i", "-r", wid, "-b", "remove,maximized_vert,maximized_horz,fullscreen,hidden"])
        run_cmd(["xprop", "-id", wid, "-remove", "_GTK_EDGE_CONSTRAINTS"])
        run_cmd(["xprop", "-id", wid, "-f", "_NET_WM_STATE", "32a", "-set", "_NET_WM_STATE", ""])
        run_cmd(["xprop", "-id", wid, "-remove", "_NET_WM_DESKTOP"])

        run_cmd(["xdotool", "windowraise", wid])
        run_cmd(["xdotool", "windowsize", wid, str(coords['width']), str(coords['height'])])
        run_cmd(["xdotool", "windowmove", wid, str(coords['left']), str(coords['top'])])

    except Exception as e:
        with open("/tmp/snapper_debug.log", "a") as f:
            f.write(f"Error in force_unlock: {e}\n")

def trigger_native_snap(direction):
    try:
        key = "Right" if direction == "right" else "Left"
        run_cmd(["xdotool", "key", f"Super+{key}"])
    except Exception as e:
        with open("/tmp/snapper_debug.log", "a") as f:
            f.write(f"Error in native_snap: {e}\n")

SOCKET_PATH = "/tmp/window_snapper.sock"
if os.path.exists(SOCKET_PATH):
    os.remove(SOCKET_PATH)

server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
server.bind(SOCKET_PATH)
server.listen(1)

while True:
    readable, _, _ = select.select([sys.stdin, server], [], [])
    for source in readable:
        if source is server:
            conn, _ = server.accept()
            conn.close()
        elif source is sys.stdin:
            raw_len = sys.stdin.buffer.read(4)
            if not raw_len: sys.exit(0)
            msg_len = struct.unpack('@I', raw_len)[0]
            msg = json.loads(sys.stdin.buffer.read(msg_len).decode('utf-8'))

            if msg.get('action') == 'force_move':
                force_unlock_and_move(msg['coords'])
            elif msg.get('action') == 'native_snap':
                trigger_native_snap(msg['direction'])
