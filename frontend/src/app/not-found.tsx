import Link from "next/link";

export default function NotFound() {
  return (
    <div className="h-screen w-screen bg-[#181818] text-slate-100 flex flex-col items-center justify-center p-6 text-center font-sans">
      <h1 className="text-4xl font-bold text-blue-500 mb-2">404</h1>
      <h2 className="text-lg font-semibold text-slate-300 mb-4">စာမျက်နှာ ရှာမတွေ့ပါ</h2>
      <Link 
        href="/"
        className="px-6 py-2.5 bg-[#0957d0] hover:bg-blue-600 text-white rounded-full text-sm font-bold shadow transition"
      >
        ပင်မစာမျက်နှာသို့ ပြန်သွားမည်
      </Link>
    </div>
  );
}
