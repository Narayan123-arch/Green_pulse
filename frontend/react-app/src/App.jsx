function App() {
  return (
    <div className="min-h-screen bg-gradient-to-r from-green-500 to-blue-500 flex items-center justify-center">
      <div className="bg-white p-10 rounded-2xl shadow-2xl text-center">
        <h1 className="text-5xl font-bold text-green-600 mb-4">
          Tailwind CSS is Working! 🎉
        </h1>

        <p className="text-gray-600 text-lg">
          If you can see colors, spacing, and styling, Tailwind is installed correctly.
        </p>

        <button className="mt-6 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition">
          Test Button
        </button>
      </div>
    </div>
  );
}

export default App;