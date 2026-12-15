// Optional relay for networks that block direct phone to phone connections.
// 1. Make a free account at metered.ca, create a TURN credential in the dashboard.
// 2. Paste the credentials fetch URL between the quotes, in this form:
//    https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=YOUR_API_KEY
// Leave it empty to use only the built-in free servers.
window.METERED_URL="https://blocknbake.metered.live/api/v1/turn/credentials?apiKey=1d6fb850822a2dd9c2f568c4fde87d1b0d53";
