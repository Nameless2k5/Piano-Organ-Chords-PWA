export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
}

export interface MidiCallbacks {
  onNoteOn?: (midi: number, velocity: number) => void;
  onNoteOff?: (midi: number) => void;
  onSustainChange?: (active: boolean) => void;
  onSwellChange?: (value: number) => void;
  onDevicesChange?: (devices: MidiDeviceInfo[]) => void;
}

export class MidiManager {
  private access: MIDIAccess | null = null;
  private selectedInputId = 'all';
  private callbacks: MidiCallbacks = {};
  private supported = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;

  public isSupported(): boolean {
    return this.supported;
  }

  public setCallbacks(callbacks: MidiCallbacks): void {
    this.callbacks = callbacks;
  }

  public getSelectedInputId(): string {
    return this.selectedInputId;
  }

  public setSelectedInputId(id: string): void {
    this.selectedInputId = id;
    this.bindInputs();
  }

  public getInputs(): MidiDeviceInfo[] {
    if (!this.access) return [];
    const list: MidiDeviceInfo[] = [];
    this.access.inputs.forEach((input) => {
      list.push({
        id: input.id,
        name: input.name || 'Thiết bị MIDI',
        manufacturer: input.manufacturer || '',
      });
    });
    return list;
  }

  public async connect(): Promise<{ ok: boolean; error?: string; devices: MidiDeviceInfo[] }> {
    if (!this.supported) {
      return {
        ok: false,
        error: 'Trình duyệt hiện tại chưa hỗ trợ Web MIDI API (hãy dùng Chrome/Edge trên máy tính hoặc Android).',
        devices: [],
      };
    }

    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.access.onstatechange = () => {
        this.bindInputs();
        this.callbacks.onDevicesChange?.(this.getInputs());
      };
      this.bindInputs();
      const devices = this.getInputs();
      this.callbacks.onDevicesChange?.(devices);
      return { ok: true, devices };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể truy cập thiết bị MIDI.';
      return { ok: false, error: msg, devices: [] };
    }
  }

  private bindInputs(): void {
    if (!this.access) return;
    this.access.inputs.forEach((input) => {
      input.onmidimessage = null;
      if (this.selectedInputId === 'all' || this.selectedInputId === input.id) {
        input.onmidimessage = (event) => this.handleMidiMessage(event);
      }
    });
  }

  private handleMidiMessage(event: MIDIMessageEvent): void {
    const data = event.data;
    if (!data || data.length < 2) return;
    const status = data[0] & 0xf0;
    const data1 = data[1];
    const data2 = data.length > 2 ? data[2] : 0;

    if (status === 0x90) {
      if (data2 > 0) {
        this.callbacks.onNoteOn?.(data1, data2 / 127);
      } else {
        this.callbacks.onNoteOff?.(data1);
      }
    } else if (status === 0x80) {
      this.callbacks.onNoteOff?.(data1);
    } else if (status === 0xb0) {
      // Control Change
      if (data1 === 64) {
        this.callbacks.onSustainChange?.(data2 >= 64);
      } else if (data1 === 11 || data1 === 7) {
        this.callbacks.onSwellChange?.(data2 / 127);
      }
    }
  }
}

export const midiManager = new MidiManager();
