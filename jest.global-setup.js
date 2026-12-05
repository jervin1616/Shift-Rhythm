// Run every test in a fixed US time zone so daylight saving tests are repeatable.
module.exports = async () => {
  process.env.TZ = 'America/New_York';
};
