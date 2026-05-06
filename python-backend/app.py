import socket
from pathlib import Path
import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import socketio
import vgamepad as vg

app = FastAPI(title="Virtual Gamepad Server")
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio, app)
BASE_DIR = Path(__file__).resolve().parent

app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")

gamepads = {}

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")

@sio.event
async def connect(sid, environ):
    print(f"[+] Client connected: {sid}")
    try:
        gamepads[sid] = vg.VX360Gamepad()
        print(f"    Gamepad allocated for {sid}")
    except Exception as e:
        print(f"    Failed to create gamepad (ViGEmBus installed?): {e}")

@sio.event
async def disconnect(sid):
    print(f"[-] Client disconnected: {sid}")
    if sid in gamepads:
        del gamepads[sid]
        print(f"    Gamepad released for {sid}")

@sio.event
async def button(sid, data):
    if sid not in gamepads: return
    gp = gamepads[sid]
    
    btn_map = {
        'A': vg.XUSB_BUTTON.XUSB_GAMEPAD_A, 'B': vg.XUSB_BUTTON.XUSB_GAMEPAD_B,
        'X': vg.XUSB_BUTTON.XUSB_GAMEPAD_X, 'Y': vg.XUSB_BUTTON.XUSB_GAMEPAD_Y,
        'LB': vg.XUSB_BUTTON.XUSB_GAMEPAD_LEFT_SHOULDER, 'RB': vg.XUSB_BUTTON.XUSB_GAMEPAD_RIGHT_SHOULDER,
        'BACK': vg.XUSB_BUTTON.XUSB_GAMEPAD_BACK, 'START': vg.XUSB_BUTTON.XUSB_GAMEPAD_START,
        'LS_CLICK': vg.XUSB_BUTTON.XUSB_GAMEPAD_LEFT_THUMB, 'RS_CLICK': vg.XUSB_BUTTON.XUSB_GAMEPAD_RIGHT_THUMB,
    }
    
    dpad_map = {
        'UP': vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_UP, 'DOWN': vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_DOWN,
        'LEFT': vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_LEFT, 'RIGHT': vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_RIGHT,
    }
    
    action, btn = data.get('action'), data.get('button')
    
    if btn in btn_map:
        gp.press_button(button=btn_map[btn]) if action == 'pressed' else gp.release_button(button=btn_map[btn])
    elif btn in dpad_map:
        gp.press_button(button=dpad_map[btn]) if action == 'pressed' else gp.release_button(button=dpad_map[btn])
            
    gp.update()

@sio.event
async def joystick(sid, data):
    if sid not in gamepads: return
    gp = gamepads[sid]
    stick, x, y = data.get('stick'), data.get('x', 0.0), data.get('y', 0.0)
    
    if stick == 'LS':
        gp.left_joystick_float(x_value_float=x, y_value_float=y)
    elif stick == 'RS':
        gp.right_joystick_float(x_value_float=x, y_value_float=y)
        
    gp.update()

@sio.event
async def trigger(sid, data):
    if sid not in gamepads: return
    gp = gamepads[sid]
    trig, value = data.get('trigger'), float(data.get('value', 0.0))
    
    if trig == 'LT':
        gp.left_trigger_float(value_float=value)
    elif trig == 'RT':
        gp.right_trigger_float(value_float=value)
        
    gp.update()

if __name__ == "__main__":
    ip = get_local_ip()
    print("="*50)
    print(" VIRTUAL GAMEPAD SERVER IS RUNNING ")
    print(f" Connect from your phone via LAN: http://{ip}:8000")
    print(" Ensure ViGEmBus driver is installed on this PC.")
    print("="*50)
    uvicorn.run("app:socket_app", host="0.0.0.0", port=8000, log_level="warning")
