export type TeamId = 'red' | 'blue';

export interface QuizQuestion {
  id: number;
  question: string;
  options: {
    label: 'A' | 'B' | 'C' | 'D';
    text: string;
  }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  topic: string;
}

export interface TeamConfig {
  id: TeamId;
  name: string;
  shortName: string;
  supporterName: string;
  number: string;
  primaryHex: string;
  accentHex: string;
  colorNum: number;
  accentNum: number;
}

export const TEAMS: Record<TeamId, TeamConfig> = {
  red: {
    id: 'red',
    name: 'Tim Merah · Garuda Turbo',
    shortName: 'Garuda Turbo',
    supporterName: 'Suporter Tribun Utara',
    number: '01',
    primaryHex: '#EF4444',
    accentHex: '#F59E0B',
    colorNum: 0xef4444,
    accentNum: 0xf59e0b,
  },
  blue: {
    id: 'blue',
    name: 'Tim Biru · Siber Kilat',
    shortName: 'Siber Kilat',
    supporterName: 'Suporter Tribun Selatan',
    number: '02',
    primaryHex: '#0EA5E9',
    accentHex: '#22D3EE',
    colorNum: 0x0ea5e9,
    accentNum: 0x22d3ee,
  },
};

export const INFORMATIKA_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'Perangkat keras komputer disebut juga ...',
    options: [
      { label: 'A', text: 'Software' },
      { label: 'B', text: 'Hardware' },
      { label: 'C', text: 'Brainware' },
      { label: 'D', text: 'Malware' },
    ],
    correctLabel: 'B',
    explanation: 'Hardware adalah sebutan untuk seluruh komponen fisik komputer yang dapat dilihat dan disentuh.',
    topic: 'Konsep Dasar',
  },
  {
    id: 2,
    question: 'Berikut ini yang termasuk perangkat masukan (input device) adalah ...',
    options: [
      { label: 'A', text: 'Monitor' },
      { label: 'B', text: 'Printer' },
      { label: 'C', text: 'Keyboard' },
      { label: 'D', text: 'Speaker' },
    ],
    correctLabel: 'C',
    explanation: 'Keyboard berfungsi memasukkan data berupa huruf, angka, dan perintah ke dalam komputer.',
    topic: 'Perangkat Input',
  },
  {
    id: 3,
    question: 'Perangkat yang berfungsi menampilkan hasil pengolahan data secara visual adalah ...',
    options: [
      { label: 'A', text: 'Monitor' },
      { label: 'B', text: 'Mouse' },
      { label: 'C', text: 'Mikrofon' },
      { label: 'D', text: 'Scanner' },
    ],
    correctLabel: 'A',
    explanation: 'Monitor adalah perangkat output yang menampilkan teks, gambar, dan video secara visual di layar.',
    topic: 'Perangkat Output',
  },
  {
    id: 4,
    question: 'Komponen yang sering disebut sebagai otak komputer adalah ...',
    options: [
      { label: 'A', text: 'RAM' },
      { label: 'B', text: 'CPU' },
      { label: 'C', text: 'Hard disk' },
      { label: 'D', text: 'Keyboard' },
    ],
    correctLabel: 'B',
    explanation: 'CPU (Central Processing Unit) memproses semua instruksi dan perhitungan utama di dalam komputer.',
    topic: 'Pemrosesan',
  },
  {
    id: 5,
    question: 'Perangkat yang digunakan untuk menggerakkan pointer pada layar adalah ...',
    options: [
      { label: 'A', text: 'Printer' },
      { label: 'B', text: 'Mouse' },
      { label: 'C', text: 'Speaker' },
      { label: 'D', text: 'Proyektor' },
    ],
    correctLabel: 'B',
    explanation: 'Mouse merupakan perangkat penunjuk (pointing device) untuk mengarahkan kursor dan memilih menu.',
    topic: 'Perangkat Input',
  },
  {
    id: 6,
    question: 'Fungsi utama RAM adalah ...',
    options: [
      { label: 'A', text: 'Menyimpan data sementara saat komputer bekerja' },
      { label: 'B', text: 'Mencetak dokumen' },
      { label: 'C', text: 'Menampilkan gambar' },
      { label: 'D', text: 'Menghubungkan komputer ke listrik' },
    ],
    correctLabel: 'A',
    explanation: 'RAM menyimpan data dan program yang sedang aktif secara sementara agar cepat diakses prosesor.',
    topic: 'Memori',
  },
  {
    id: 7,
    question: 'Perangkat keras untuk mencetak dokumen ke kertas adalah ...',
    options: [
      { label: 'A', text: 'Scanner' },
      { label: 'B', text: 'Webcam' },
      { label: 'C', text: 'Printer' },
      { label: 'D', text: 'Monitor' },
    ],
    correctLabel: 'C',
    explanation: 'Printer menghasilkan salinan fisik (hardcopy) berupa teks atau gambar di atas kertas.',
    topic: 'Perangkat Output',
  },
  {
    id: 8,
    question: 'Alat yang digunakan untuk memindai dokumen atau gambar menjadi data digital adalah ...',
    options: [
      { label: 'A', text: 'Scanner' },
      { label: 'B', text: 'Speaker' },
      { label: 'C', text: 'Joystick' },
      { label: 'D', text: 'Proyektor' },
    ],
    correctLabel: 'A',
    explanation: 'Scanner memindai dokumen fisik atau foto lalu mengubahnya menjadi berkas gambar digital.',
    topic: 'Perangkat Input',
  },
  {
    id: 9,
    question: 'Manakah yang termasuk media penyimpanan data?',
    options: [
      { label: 'A', text: 'RAM' },
      { label: 'B', text: 'SSD' },
      { label: 'C', text: 'Monitor' },
      { label: 'D', text: 'Mikrofon' },
    ],
    correctLabel: 'B',
    explanation: 'SSD (Solid State Drive) adalah media penyimpanan permanen berkecepatan tinggi untuk file dan sistem operasi.',
    topic: 'Penyimpanan',
  },
  {
    id: 10,
    question: 'Motherboard berfungsi untuk ...',
    options: [
      { label: 'A', text: 'Menghubungkan berbagai komponen komputer' },
      { label: 'B', text: 'Mengeluarkan suara' },
      { label: 'C', text: 'Mencetak gambar' },
      { label: 'D', text: 'Mengetik teks' },
    ],
    correctLabel: 'A',
    explanation: 'Motherboard adalah papan sirkuit utama yang menghubungkan CPU, RAM, penyimpanan, dan kartu ekspansi.',
    topic: 'Komponen Internal',
  },
  {
    id: 11,
    question: 'Perangkat yang menghasilkan keluaran berupa suara adalah ...',
    options: [
      { label: 'A', text: 'Keyboard' },
      { label: 'B', text: 'Speaker' },
      { label: 'C', text: 'Scanner' },
      { label: 'D', text: 'Touchpad' },
    ],
    correctLabel: 'B',
    explanation: 'Speaker mengubah sinyal audio listrik dari komputer menjadi gelombang suara yang dapat didengar.',
    topic: 'Perangkat Output',
  },
  {
    id: 12,
    question: 'Perangkat input yang digunakan untuk merekam suara adalah ...',
    options: [
      { label: 'A', text: 'Mikrofon' },
      { label: 'B', text: 'Monitor' },
      { label: 'C', text: 'Printer' },
      { label: 'D', text: 'Proyektor' },
    ],
    correctLabel: 'A',
    explanation: 'Mikrofon menangkap gelombang suara dari pengguna dan mengubahnya menjadi sinyal audio digital.',
    topic: 'Perangkat Input',
  },
  {
    id: 13,
    question: 'Kepanjangan dari CPU adalah ...',
    options: [
      { label: 'A', text: 'Central Processing Unit' },
      { label: 'B', text: 'Computer Personal Utility' },
      { label: 'C', text: 'Control Program User' },
      { label: 'D', text: 'Central Print Unit' },
    ],
    correctLabel: 'A',
    explanation: 'CPU adalah singkatan dari Central Processing Unit, unit pemroses pusat pada komputer.',
    topic: 'Pemrosesan',
  },
  {
    id: 14,
    question: 'Perangkat yang menyediakan daya listrik untuk komponen komputer adalah ...',
    options: [
      { label: 'A', text: 'VGA' },
      { label: 'B', text: 'Power Supply' },
      { label: 'C', text: 'Heatsink' },
      { label: 'D', text: 'Optical Drive' },
    ],
    correctLabel: 'B',
    explanation: 'Power Supply (PSU) mengubah arus listrik AC dari stopkontak menjadi arus DC untuk menyuplai seluruh komponen.',
    topic: 'Komponen Internal',
  },
  {
    id: 15,
    question: 'Contoh perangkat keras yang dapat digunakan untuk menampilkan presentasi ke layar besar adalah ...',
    options: [
      { label: 'A', text: 'Proyektor' },
      { label: 'B', text: 'Mouse' },
      { label: 'C', text: 'RAM' },
      { label: 'D', text: 'Flashdisk' },
    ],
    correctLabel: 'A',
    explanation: 'Proyektor memancarkan gambar dari komputer ke bidang layar lebar atau dinding untuk presentasi.',
    topic: 'Perangkat Output',
  },
];

export function shuffleQuestions(questions: QuizQuestion[], seedOffset = 0): QuizQuestion[] {
  const copy = [...questions];
  for (let i = copy.length - 1; i > 0; i--) {
    const rand = Math.sin((i + 1) * 9301 + seedOffset * 49297 + Date.now() % 10007) * 10000;
    const j = Math.floor((rand - Math.floor(rand)) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
