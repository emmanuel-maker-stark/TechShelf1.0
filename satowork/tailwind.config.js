/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // NativeWind's web runtime uses this flag when its generated CSS registers.
  // Class mode permits its system-scheme initialization while the app keeps
  // following Appearance on native and syncs the .dark class on web.
  darkMode: "class",
  theme: {
    extend: {},
  },
  plugins: [],
};
