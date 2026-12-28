// Klatka z płótna gry do pamięci. Zmniejsza i odwraca ją karta graficzna, bo pełne piksele szły do ffmpeg kilka razy dłużej niż rysowanie.
export function czytnik(gl: WebGL2RenderingContext, szer: number, wys: number): () => Uint8Array<ArrayBuffer> {
  const {drawingBufferWidth: w, drawingBufferHeight: h} = gl
  const cel = gl.createFramebuffer()
  const farba = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, farba)
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, szer, wys)
  gl.bindRenderbuffer(gl.RENDERBUFFER, null)
  gl.bindFramebuffer(gl.FRAMEBUFFER, cel)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, farba)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  // Dwa bufory: jeden jest w drodze, drugi się zapełnia
  const bufory = [new Uint8Array(szer * wys * 4), new Uint8Array(szer * wys * 4)]
  let i = 0
  return () => {
    const b = bufory[i++ % 2]!
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, cel)
    gl.blitFramebuffer(0, 0, w, h, 0, wys, szer, 0, gl.COLOR_BUFFER_BIT, gl.LINEAR)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, cel)
    gl.readPixels(0, 0, szer, wys, gl.RGBA, gl.UNSIGNED_BYTE, b)
    // Three.js pamięta, że po klatce podpięty jest ekran
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return b
  }
}
