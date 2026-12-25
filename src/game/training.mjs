/** Bến tập (màn 0): đoạn sông ngắn, nước hiền, để hai người làm quen tay chuột. */
export const training = () => ({
  id: 0, name: 'Bến tập', length: 330, width: 18, shallowEdge: 1.5, deadline: null, seed: 0,
  sections: [
    { kind: 'start', start: 0, end: 30, name: 'Bến đi' },
    { kind: 'segment', start: 30, end: 170, name: 'Chèo và lái' },
    { kind: 'rest', start: 170, end: 200, name: 'Trạm nghỉ' },
    { kind: 'segment', start: 200, end: 300, name: 'Qua khúc cua' },
    { kind: 'finish', start: 300, end: 330, name: 'Bến đến' },
  ],
  bends: [{ start: 215, end: 242, radius: 30, direction: 'left' }],
  features: [
    { id: 'T-WARM-A', type: 'softGate', s: 42, y: 1.5, width: 6, params: { harmless: true, role: 'warmup' } },
    { id: 'T-WARM-B', type: 'softGate', s: 54, y: -1.5, width: 6, params: { harmless: true, role: 'warmup' } },
    { id: 'T-HYACINTH', type: 'hyacinth', s: 45, end: 60, params: {} },
    { id: 'T-ROCK-1', type: 'rock', s: 88, y: 2.6, radius: 1, params: {} },
    { id: 'T-DUCKS', type: 'ducks', s: 124, end: 130, y: -3.6, params: { count: 4, flockWidth: 3 } },
    // Từ giữa luồng, chèo tới mép cát bên phải được mà chưa phải mắc cạn.
    { id: 'T-SAND', type: 'shoal', s: 135, end: 154, side: 'right', params: { intrusion: 7.6, practicePush: true } },
    { id: 'T-ROCK-2', type: 'rock', s: 236, y: -3, radius: 1, params: {} },
    { id: 'T-GATE-A', type: 'softGate', s: 255, y: 1.5, width: 6, params: { harmless: true } },
    { id: 'T-GATE-B', type: 'softGate', s: 267, y: -1.5, width: 6, params: { harmless: true } },
  ],
});
export const levelFor = (id, seed, find) => id === 0 ? training() : find(id, seed);
