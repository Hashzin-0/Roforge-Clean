/* global AudioWorkletProcessor, registerProcessor, sampleRate */
/* Convert the actual device rate to mono, little-endian 16 kHz PCM. */
class RoforgeCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.phase = 0;
    this.sum = 0;
    this.frame = new ArrayBuffer(1280 * 2);
    this.view = new DataView(this.frame);
    this.offset = 0;
  }
  emit(value) {
    const sample = Math.max(-1, Math.min(1, value));
    this.view.setInt16(this.offset * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    this.offset++;
    if (this.offset === 1280) {
      this.port.postMessage(this.frame, [this.frame]);
      this.frame = new ArrayBuffer(1280 * 2);
      this.view = new DataView(this.frame);
      this.offset = 0;
    }
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    // Integrate each input sample over the output interval, including
    // fractional boundaries at rates such as 44.1 kHz.
    for (let i = 0; i < channel.length; i++) {
      let remaining = 16000;
      while (remaining > 0) {
        const take = Math.min(remaining, sampleRate - this.phase);
        this.sum += channel[i] * take;
        this.phase += take;
        remaining -= take;
        if (this.phase >= sampleRate) {
          this.emit(this.sum / sampleRate);
          this.phase = 0;
          this.sum = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("roforge-voice-capture", RoforgeCapture);
