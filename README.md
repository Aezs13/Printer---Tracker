# Printing Business Tracker (React + Vite + Tailwind)

A simple mobile-friendly tracker for your printing orders. Saves data in your browser (LocalStorage).

## Quick Start (Windows)
1. Install **Node.js LTS** from nodejs.org.
2. Open this folder in **VS Code** → open the **Terminal**.
3. If PowerShell blocks npm, run:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```
   Or switch the terminal to **Command Prompt**.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```
6. Open the **Local** URL it prints (e.g. `http://localhost:5173`).

## Edit price table
Open `src/App.jsx` and adjust `priceTable` if your rates change.

## Build for production
```bash
npm run build
npm run preview
```
