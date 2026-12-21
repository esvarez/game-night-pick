module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    // Inlines Drizzle's .sql migrations into drizzle/migrations.js.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
