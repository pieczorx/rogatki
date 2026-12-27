// Musi być importowane pierwsze: socket.io zapamiętuje WebSocket już przy wczytaniu.
// Strona stoi na wspólnym serwerze, a świat na próbnym, żeby testy nie bałaganiły innym.
const port = new URLSearchParams(location.search).get('serwer') ?? '4713'
const Real = WebSocket
window.WebSocket = class extends Real {
  constructor(url: string | URL, protocols?: string | string[]) {
    super(String(url).replace(/\/\/[^/]+/, `//localhost:${port}`), protocols)
  }
}
