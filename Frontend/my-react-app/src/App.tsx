function App() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="bg-white p-10 rounded-xl shadow-xl">
        <h1 className="text-5xl font-bold text-blue-600">
          Tailwind CSS is Working! 🚀
        </h1>

        <p className="mt-4 text-gray-600">
          React + TypeScript + Vite + Tailwind v4
        </p>

        <button className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
          Click Me
        </button>
      </div>
    </div>
  );
}

export default App;