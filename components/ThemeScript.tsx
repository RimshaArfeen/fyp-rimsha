
//components/ThemeScript.tsx
import Script from "next/script";

export default function ThemeScript() {
  const code = `try{if(localStorage.getItem("pulse-theme")==="dark"){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}`;
  return (
    <Script id="pulse-theme" strategy="beforeInteractive">
      {code}
    </Script>
  );
}