"use client";
import { Printer } from "lucide-react";
export function PrintButton() {
  return <button onClick={() => window.print()} className="pill-dark"><Printer size={15} /> Print / PDF</button>;
}
