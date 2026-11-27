"use client";


import { useEffect } from "react";
import { setServerOffset } from "@/components/live-clock";


// รับเวลาจากเซิร์ฟเวอร์ แล้วคำนวณส่วนต่างจากนาฬิกาเครื่อง
// (อัปเดตซ้ำทุกครั้งที่หน้ารีเฟรชข้อมูล เช่น ทุก 30 วินาทีในหน้าแรก)
export default function ServerClock({ serverTime }: { serverTime: number }) {
  useEffect(() => {
    setServerOffset(serverTime - Date.now());
  }, [serverTime]);


  return null;
}



