"use client";
import dynamic from "next/dynamic";
export const ClientMap = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="h-[320px] rounded-[18px] bg-[#E8EAED] animate-pulse" /> });
