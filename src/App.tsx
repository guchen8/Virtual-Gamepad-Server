import React, { useEffect, useRef, useState } from 'react';
import nipplejs from 'nipplejs';

export default function App() {
  const leftZoneRef = useRef<HTMLDivElement>(null);
  const rightZoneRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;

    if (leftZoneRef.current && rightZoneRef.current) {
        const managerLeft = nipplejs.create({
            zone: leftZoneRef.current,
            mode: 'static',
            position: { left: '50%', top: '50%' },
            color: 'white',
            size: 100
        });

        const managerRight = nipplejs.create({
            zone: rightZoneRef.current,
            mode: 'static',
            position: { left: '50%', top: '50%' },
            color: 'white',
            size: 100
        });

        return () => {
            managerLeft.destroy();
            managerRight.destroy();
        }
    }
  }, [started]);

  const handleStart = () => {
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch((e) => console.log(e));
    }
    setStarted(true);
  }

  const rumble = () => {
      if (navigator.vibrate) {
          navigator.vibrate(20);
      }
  };

  const handleBtnPress = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    rumble();
    (e.target as HTMLElement).classList.add('active');
  };

  const handleBtnRelease = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).classList.remove('active');
  };

  if (!started) {
      return (
          <div className="fixed inset-0 bg-black/90 flex justify-center items-center z-50 text-white flex-col">
              <h1 className="text-3xl mb-8 font-bold">Virtual Gamepad Web UI</h1>
              <p className="mb-4 max-w-md text-center text-gray-400">
                  You can test the UI layout here. To use the actual Xbox 360 controller logic,
                  download the Python backend code provided in the workspace ("python-backend" folder) to your Windows PC.
              </p>
              <button 
                onClick={handleStart}
                className="px-8 py-4 bg-zinc-800 text-green-500 border-2 border-green-500 rounded-xl text-xl cursor-pointer hover:bg-zinc-700 font-bold"
              >
                  Click to Start Preview
              </button>
          </div>
      )
  }

  return (
    <div className="flex flex-col w-full h-screen bg-[#121417] text-white overflow-hidden landscape-container items-center justify-center p-2">
        
        <div className="controller-base w-full h-full relative">
            {/* sliders */}
            <div className="flex justify-between px-10" style={{gridColumn: '1 / 4'}}>
                <div className="flex flex-col items-center gap-2 w-auto">
                    <span className="text-[10px] uppercase tracking-widest font-bold font-mono text-[#6b7280]">LT — Left Trigger</span>
                    <input type="range" min="0" max="1" step="0.01" defaultValue="0" 
                        className="vertical-slider" 
                        onTouchEnd={(e) => (e.target as HTMLInputElement).value = '0'}
                        onMouseUp={(e) => (e.target as HTMLInputElement).value = '0'}
                    />
                </div>
                <div className="flex flex-col items-center gap-2 w-auto">
                    <span className="text-[10px] uppercase tracking-widest font-bold font-mono text-[#6b7280]">RT — Right Trigger</span>
                    <input type="range" min="0" max="1" step="0.01" defaultValue="0" 
                        className="vertical-slider" 
                        onTouchEnd={(e) => (e.target as HTMLInputElement).value = '0'}
                        onMouseUp={(e) => (e.target as HTMLInputElement).value = '0'}
                    />
                </div>
            </div>

            <div className="pad-body">
                
                {/* left */}
                <div className="flex flex-col items-center justify-between relative h-full">
                    <div className="grid grid-cols-[repeat(3,40px)] grid-rows-[repeat(3,40px)] gap-1 w-auto h-auto mt-2 relative z-10">
                        <button className="bg-[#2a2d35] rounded-md border border-[#3a3e47] col-[2/3] row-[1/2] flex items-center justify-center" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}></button>
                        <button className="bg-[#2a2d35] rounded-md border border-[#3a3e47] col-[1/2] row-[2/3] flex items-center justify-center" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}></button>
                        <button className="bg-[#2a2d35] rounded-md border border-[#3a3e47] col-[3/4] row-[2/3] flex items-center justify-center" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}></button>
                        <button className="bg-[#2a2d35] rounded-md border border-[#3a3e47] col-[2/3] row-[3/4] flex items-center justify-center" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}></button>
                    </div>
                    
                    <div className="flex flex-col items-center gap-2">
                        <button className="w-[24px] h-[24px] rounded-full bg-[#2a2d35] text-[8px] border border-[#3a3e47] shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] z-10 font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>LS</button>
                        <div ref={leftZoneRef} className="w-[140px] h-[140px] bg-[#101114] border-[4px] border-black rounded-full relative shadow-[inset_0_10px_20px_rgba(0,0,0,0.6)]"></div>
                    </div>
                </div>

                {/* center */}
                <div className="flex flex-col justify-end items-stretch pb-5 h-full">
                    <div className="flex justify-center gap-5 w-full mb-5">
                        <button className="w-[100px] h-[auto] py-3 bg-[#2a2d35] rounded-[30px] border border-[#3a3e47] text-xs font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>LB</button>
                        <button className="w-[100px] h-[auto] py-3 bg-[#2a2d35] rounded-[30px] border border-[#3a3e47] text-xs font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>RB</button>
                    </div>
                    <div className="grid grid-cols-[repeat(2,1fr)] gap-4">
                        <button className="p-2 bg-[#2a2d35] border border-[#3a3e47] rounded-lg text-[11px] uppercase tracking-widest font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>SELECT</button>
                        <button className="p-2 bg-[#2a2d35] border border-[#3a3e47] rounded-lg text-[11px] uppercase tracking-widest font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>START</button>
                    </div>
                </div>

                {/* right */}
                <div className="flex flex-col items-center justify-between relative h-full">
                    <div className="grid grid-cols-[repeat(3,50px)] grid-rows-[repeat(3,50px)] gap-2 w-auto h-auto mt-2 relative z-10">
                        <button className="rounded-full bg-[#FFEB3B] text-black shadow-[0_4px_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] col-[2/3] row-[1/2] font-bold text-lg active:translate-y-1" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>Y</button>
                        <button className="rounded-full bg-[#2196F3] text-white shadow-[0_4px_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] col-[1/2] row-[2/3] font-bold text-lg active:translate-y-1" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>X</button>
                        <button className="rounded-full bg-[#F44336] text-white shadow-[0_4px_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] col-[3/4] row-[2/3] font-bold text-lg active:translate-y-1" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>B</button>
                        <button className="rounded-full bg-[#4CAF50] text-white shadow-[0_4px_0_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.1)] col-[2/3] row-[3/4] font-bold text-lg active:translate-y-1" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>A</button>
                    </div>

                    <div className="flex flex-col items-center gap-2">
                        <button className="w-[24px] h-[24px] rounded-full bg-[#2a2d35] text-[8px] border border-[#3a3e47] shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] z-10 font-bold" onTouchStart={handleBtnPress} onTouchEnd={handleBtnRelease} onMouseDown={handleBtnPress} onMouseUp={handleBtnRelease}>RS</button>
                        <div ref={rightZoneRef} className="w-[140px] h-[140px] bg-[#101114] border-[4px] border-black rounded-full relative shadow-[inset_0_10px_20px_rgba(0,0,0,0.6)]"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  )
}
