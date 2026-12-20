import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Download,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  LogOut,
  FileSpreadsheet,
} from 'lucide-react';

const BULAN_LIST = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const STATUS_OPTIONS = [
  { key: 'H', label: 'Hadir', short: 'H', badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' },
  { key: 'T', label: 'Telat', short: 'T', badge: 'bg-amber-500/20 text-amber-400 border-amber-500/40' },
  { key: 'I', label: 'Izin', short: 'I', badge: 'bg-blue-500/20 text-blue-400 border-blue-500/40' },
  { key: 'S', label: 'Sakit', short: 'S', badge: 'bg-purple-500/20 text-purple-400 border-purple-500/40' },
  { key: 'A', label: 'Alpha', short: 'A', badge: 'bg-rose-500/20 text-rose-400 border-rose-500/40' },
];

const DEFAULT_EMPLOYEES = [
  { id: 'EMP-001', name: 'Budi Santoso', role: 'Kepala Produksi' },
  { id: 'EMP-002', name: 'Siti Rahma', role: 'Admin Office' },
  { id: 'EMP-003', name: 'Agus Pratama', role: 'Operator Jahit' },
  { id: 'EMP-004', name: 'Rina Wijaya', role: 'QC & Packing' },
];

const getDaysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();

const formatNowTime = () => {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).replace(/\./g, ':');
};

export default function AttendanceHRDView() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [liveClock, setLiveClock] = useState(formatNowTime());
  const [searchTerm, setSearchTerm] = useState('');

  // Daftar Karyawan
  const [employees, setEmployees] = useState(() => {
    const saved = localStorage.getItem('core_hrd_employees_v1');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return DEFAULT_EMPLOYEES;
  });

  // Data Absensi tersimpan per tahun (key: "YYYY-MM-DD" -> { [empId]: { status, checkIn, checkOut } })
  const [attendanceData, setAttendanceData] = useState(() => {
    const saved = localStorage.getItem(`core_hrd_attendance_v1_${currentYear}`);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return {};
  });

  // Modal Tambah Karyawan
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [newEmp, setNewEmp] = useState({ name: '', role: '' });

  // Modal Isi / Edit Absensi Real-Time per Sel
  const [activeCell, setActiveCell] = useState(null); // { emp, day, dateKey }

  // Jam live di header
  useEffect(() => {
    const timer = setInterval(() => setLiveClock(formatNowTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Muat ulang data absensi saat tahun diganti
  useEffect(() => {
    const saved = localStorage.getItem(`core_hrd_attendance_v1_${selectedYear}`);
    if (saved) {
      try {
        setAttendanceData(JSON.parse(saved));
        return;
      } catch (e) { console.error(e); }
    }
    setAttendanceData({});
  }, [selectedYear]);

  // Simpan perubahan absensi ke localStorage per tahun
  useEffect(() => {
    localStorage.setItem(`core_hrd_attendance_v1_${selectedYear}`, JSON.stringify(attendanceData));
  }, [attendanceData, selectedYear]);

  // Simpan perubahan karyawan
  useEffect(() => {
    localStorage.setItem('core_hrd_employees_v1', JSON.stringify(employees));
  }, [employees]);

  // Pilihan tahun otomatis (tahun lalu s/d 3 tahun ke depan dari tahun saat ini)
  const yearOptions = useMemo(() => {
    const years = [];
    for (let y = currentYear - 1; y <= currentYear + 3; y++) years.push(y);
    return years;
  }, [currentYear]);

  const totalDays = getDaysInMonth(selectedYear, selectedMonth);
  const daysArray = useMemo(() => Array.from({ length: totalDays }, (_, i) => i + 1), [totalDays]);

  const makeDateKey = (year, monthIdx, day) => {
    const m = String(monthIdx + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  // Simpan status absensi dengan JAM REAL-TIME saat diklik HRD
  const handleSetAttendance = (empId, dateKey, statusKey) => {
    const nowTime = formatNowTime();
    setAttendanceData((prev) => {
      const dayRecord = prev[dateKey] || {};
      const existing = dayRecord[empId] || {};
      return {
        ...prev,
        [dateKey]: {
          ...dayRecord,
          [empId]: {
            status: statusKey,
            checkIn: statusKey === 'H' || statusKey === 'T' ? (existing.checkIn || nowTime) : nowTime,
            checkOut: existing.checkOut || '',
          },
        },
      };
    });
    setActiveCell(null);
  };

  // Rekam jam pulang real-time
  const handleSetCheckOut = (empId, dateKey) => {
    const nowTime = formatNowTime();
    setAttendanceData((prev) => {
      const dayRecord = prev[dateKey] || {};
      const existing = dayRecord[empId] || { status: 'H', checkIn: nowTime };
      return {
        ...prev,
        [dateKey]: {
          ...dayRecord,
          [empId]: {
            ...existing,
            checkOut: nowTime,
          },
        },
      };
    });
    setActiveCell(null);
  };

  const handleClearCell = (empId, dateKey) => {
    setAttendanceData((prev) => {
      const dayRecord = { ...(prev[dateKey] || {}) };
      delete dayRecord[empId];
      return { ...prev, [dateKey]: dayRecord };
    });
    setActiveCell(null);
  };

  const handleAddEmployee = (e) => {
    e.preventDefault();
    if (!newEmp.name.trim()) return;
    const emp = {
      id: 'EMP-' + String(Math.floor(100 + Math.random() * 900)),
      name: newEmp.name.trim(),
      role: newEmp.role.trim() || 'Staf',
    };
    setEmployees([...employees, emp]);
    setNewEmp({ name: '', role: '' });
    setShowAddEmp(false);
  };

  const handleDeleteEmployee = (id) => {
    if (confirm('Hapus karyawan ini dari daftar absensi?')) {
      setEmployees(employees.filter((e) => e.id !== id));
    }
  };

  // Hitung rekap per karyawan dalam bulan terpilih
  const getMonthlySummary = (empId) => {
    const summary = { H: 0, T: 0, I: 0, S: 0, A: 0 };
    daysArray.forEach((day) => {
      const key = makeDateKey(selectedYear, selectedMonth, day);
      const rec = attendanceData[key]?.[empId];
      if (rec && summary[rec.status] !== undefined) {
        summary[rec.status] += 1;
      }
    });
    return summary;
  };

  // Download Absensi Per Bulan ke File Excel (.xls) tanpa library eksternal
  const handleDownloadExcel = () => {
    const monthName = BULAN_LIST[selectedMonth];
    const headerDays = daysArray
      .map((d) => `<th style="background:#1e293b;color:#f8fafc;border:1px solid #94a3b8;padding:4px;text-align:center;">${d}</th>`)
      .join('');

    const rowsHtml = employees
      .map((emp, idx) => {
        const sum = getMonthlySummary(emp.id);
        const dayCells = daysArray
          .map((d) => {
            const key = makeDateKey(selectedYear, selectedMonth, d);
            const rec = attendanceData[key]?.[emp.id];
            if (!rec) return `<td style="border:1px solid #cbd5e1;text-align:center;font-size:10px;">-</td>`;
            const timeInfo = rec.checkOut
              ? `${rec.checkIn} / ${rec.checkOut}`
              : rec.checkIn;
            return `<td style="border:1px solid #cbd5e1;text-align:center;font-size:10px;"><b>${rec.status}</b><br/>${timeInfo}</td>`;
          })
          .join('');

        return `
          <tr>
            <td style="border:1px solid #cbd5e1;text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #cbd5e1;">${emp.id}</td>
            <td style="border:1px solid #cbd5e1;"><b>${emp.name}</b></td>
            <td style="border:1px solid #cbd5e1;">${emp.role}</td>
            ${dayCells}
            <td style="border:1px solid #cbd5e1;text-align:center;font-weight:bold;color:#059669;">${sum.H}</td>
            <td style="border:1px solid #cbd5e1;text-align:center;font-weight:bold;color:#d97706;">${sum.T}</td>
            <td style="border:1px solid #cbd5e1;text-align:center;font-weight:bold;color:#2563eb;">${sum.I}</td>
            <td style="border:1px solid #cbd5e1;text-align:center;font-weight:bold;color:#7c3aed;">${sum.S}</td>
            <td style="border:1px solid #cbd5e1;text-align:center;font-weight:bold;color:#e11d48;">${sum.A}</td>
          </tr>
        `;
      })
      .join('');

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8" /></head>
      <body>
        <h2 style="margin-bottom:4px;">REKAP ABSENSI MANUAL HRD - CORE PROJECT</h2>
        <p style="margin-top:0;">Periode: <b>${monthName} ${selectedYear}</b> | Diunduh pada: ${new Date().toLocaleString('id-ID')}</p>
        <p style="font-size:11px;">Keterangan: <b>H</b> = Hadir, <b>T</b> = Telat, <b>I</b> = Izin, <b>S</b> = Sakit, <b>A</b> = Alpha (Jam dicatat real-time saat klik HRD)</p>
        <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11px;">
          <thead>
            <tr>
              <th style="background:#0f172a;color:#fbbf24;border:1px solid #94a3b8;padding:6px;">No</th>
              <th style="background:#0f172a;color:#fbbf24;border:1px solid #94a3b8;padding:6px;">ID</th>
              <th style="background:#0f172a;color:#fbbf24;border:1px solid #94a3b8;padding:6px;">Nama Karyawan</th>
              <th style="background:#0f172a;color:#fbbf24;border:1px solid #94a3b8;padding:6px;">Jabatan</th>
              ${headerDays}
              <th style="background:#065f46;color:#ffffff;border:1px solid #94a3b8;padding:6px;">H</th>
              <th style="background:#92400e;color:#ffffff;border:1px solid #94a3b8;padding:6px;">T</th>
              <th style="background:#1e40af;color:#ffffff;border:1px solid #94a3b8;padding:6px;">I</th>
              <th style="background:#5b21b6;color:#ffffff;border:1px solid #94a3b8;padding:6px;">S</th>
              <th style="background:#9f1239;color:#ffffff;border:1px solid #94a3b8;padding:6px;">A</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Absensi_CORE_${monthName}_${selectedYear}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const todayKey = makeDateKey(currentYear, currentMonth, new Date().getDate());

  return (
    <div className="space-y-6 text-slate-100 max-w-full mx-auto">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-900 border border-amber-500/40 p-6 rounded-3xl shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-1 bg-amber-500 text-slate-950 font-bold text-[10px] rounded-md uppercase tracking-wide">
            Modul HRD & Absensi
          </span>
          <h1 className="text-2xl font-black text-white mt-1">
            Absensi Manual HRD (1 Tahun Otomatis)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Klik tanggal untuk mencatat absensi sesuai jam real-time saat diklik. Kalender otomatis menyesuaikan setiap tahun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-950 border border-amber-500/40 px-4 py-2 rounded-xl flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold leading-none">Jam Real-Time</p>
              <p className="text-sm font-black font-mono text-amber-300">{liveClock}</p>
            </div>
          </div>

          <button
            onClick={() => setShowAddEmp(true)}
            className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Karyawan
          </button>

          <button
            onClick={handleDownloadExcel}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Download Excel ({BULAN_LIST[selectedMonth]})
          </button>
        </div>
      </div>

      {/* FILTER BULAN, TAHUN & PENCARIAN */}
      <div className="bg-slate-900/80 border border-amber-500/30 p-4 rounded-2xl shadow-xl flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-300">Bulan:</span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-400"
            >
              {BULAN_LIST.map((bulan, idx) => (
                <option key={bulan} value={idx}>{bulan}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">Tahun:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <span className="text-[11px] text-slate-400 px-2.5 py-1 bg-slate-950 rounded-lg border border-slate-800">
            Total <strong className="text-white">{totalDays} Hari</strong> di {BULAN_LIST[selectedMonth]} {selectedYear}
          </span>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Cari nama / jabatan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* LEGENDA */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="text-slate-400 font-bold mr-1">Keterangan:</span>
        {STATUS_OPTIONS.map((opt) => (
          <span key={opt.key} className={`px-2.5 py-1 rounded-full border font-bold ${opt.badge}`}>
            {opt.short} = {opt.label}
          </span>
        ))}
        <span className="text-slate-500 ml-auto">* Klik kotak tanggal untuk isi/ubah absen sesuai jam real-time</span>
      </div>

      {/* TABEL ABSENSI BULANAN */}
      <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-950 text-slate-300 uppercase text-[10px]">
              <tr>
                <th className="px-3 py-3 border-b border-r border-slate-800 sticky left-0 bg-slate-950 z-20 min-w-[200px]">
                  Karyawan
                </th>
                {daysArray.map((day) => {
                  const dateKey = makeDateKey(selectedYear, selectedMonth, day);
                  const isToday = dateKey === todayKey;
                  const dayOfWeek = new Date(selectedYear, selectedMonth, day).getDay();
                  const isWeekend = dayOfWeek === 0;
                  return (
                    <th
                      key={day}
                      className={`px-1.5 py-2 border-b border-r border-slate-800 text-center min-w-[54px] ${
                        isToday
                          ? 'bg-amber-500/20 text-amber-300'
                          : isWeekend
                          ? 'bg-rose-500/10 text-rose-400'
                          : ''
                      }`}
                    >
                      <div className="font-black text-xs">{day}</div>
                      {isToday && <div className="text-[8px] font-bold">HARI INI</div>}
                    </th>
                  );
                })}
                <th className="px-2 py-2 border-b border-r border-slate-800 text-center text-emerald-400 font-black">H</th>
                <th className="px-2 py-2 border-b border-r border-slate-800 text-center text-amber-400 font-black">T</th>
                <th className="px-2 py-2 border-b border-r border-slate-800 text-center text-blue-400 font-black">I</th>
                <th className="px-2 py-2 border-b border-r border-slate-800 text-center text-purple-400 font-black">S</th>
                <th className="px-2 py-2 border-b border-slate-800 text-center text-rose-400 font-black">A</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredEmployees.map((emp) => {
                const sum = getMonthlySummary(emp.id);
                return (
                  <tr key={emp.id} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2.5 border-r border-slate-800 sticky left-0 bg-slate-900 z-10">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-white text-xs">{emp.name}</p>
                          <p className="text-[10px] text-slate-400">{emp.id} • {emp.role}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteEmployee(emp.id)}
                          title="Hapus Karyawan"
                          className="p-1 text-slate-500 hover:text-rose-400 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    {daysArray.map((day) => {
                      const dateKey = makeDateKey(selectedYear, selectedMonth, day);
                      const rec = attendanceData[dateKey]?.[emp.id];
                      const opt = rec ? STATUS_OPTIONS.find((o) => o.key === rec.status) : null;
                      return (
                        <td
                          key={day}
                          onClick={() => setActiveCell({ emp, day, dateKey })}
                          className="px-1 py-1.5 border-r border-slate-800/70 text-center cursor-pointer hover:bg-amber-500/15 transition-colors"
                          title={
                            rec
                              ? `${emp.name} (${dateKey}): ${opt?.label} | Masuk: ${rec.checkIn}${rec.checkOut ? ` | Pulang: ${rec.checkOut}` : ''}`
                              : `Klik untuk isi absen ${emp.name} tanggal ${day}`
                          }
                        >
                          {rec && opt ? (
                            <div className={`rounded-lg px-1 py-1 border ${opt.badge}`}>
                              <div className="font-black text-[11px] leading-tight">{opt.short}</div>
                              <div className="text-[8px] font-mono opacity-90 leading-tight mt-0.5">
                                {rec.checkIn.slice(0, 5)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600 text-[10px]">·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 py-2 border-r border-slate-800 text-center font-black text-emerald-400">{sum.H}</td>
                    <td className="px-2 py-2 border-r border-slate-800 text-center font-black text-amber-400">{sum.T}</td>
                    <td className="px-2 py-2 border-r border-slate-800 text-center font-black text-blue-400">{sum.I}</td>
                    <td className="px-2 py-2 border-r border-slate-800 text-center font-black text-purple-400">{sum.S}</td>
                    <td className="px-2 py-2 text-center font-black text-rose-400">{sum.A}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL ISI ABSENSI REAL-TIME */}
      {activeCell && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 p-6 rounded-2xl max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-black text-amber-400">{activeCell.emp.name}</h3>
                <p className="text-xs text-slate-400">
                  Tanggal: <strong className="text-white">{activeCell.day} {BULAN_LIST[selectedMonth]} {selectedYear}</strong>
                </p>
              </div>
              <button onClick={() => setActiveCell(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
              <span className="text-xs text-slate-400">Jam tercatat saat diklik:</span>
              <span className="text-sm font-black font-mono text-amber-300">{liveClock}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => handleSetAttendance(activeCell.emp.id, activeCell.dateKey, opt.key)}
                  className={`py-2.5 rounded-xl border text-xs font-black cursor-pointer hover:opacity-90 ${opt.badge}`}
                >
                  {opt.short} — {opt.label}
                </button>
              ))}
              <button
                onClick={() => handleSetCheckOut(activeCell.emp.id, activeCell.dateKey)}
                className="py-2.5 rounded-xl border border-slate-600 bg-slate-800 text-white text-xs font-black cursor-pointer hover:bg-slate-700 flex items-center justify-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" /> Catat Pulang
              </button>
            </div>

            {attendanceData[activeCell.dateKey]?.[activeCell.emp.id] && (
              <div className="text-[11px] bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-slate-300 space-y-1">
                <p>Status saat ini: <strong>{attendanceData[activeCell.dateKey][activeCell.emp.id].status}</strong></p>
                <p>Jam Masuk/Klik: <strong className="font-mono text-emerald-400">{attendanceData[activeCell.dateKey][activeCell.emp.id].checkIn}</strong></p>
                {attendanceData[activeCell.dateKey][activeCell.emp.id].checkOut && (
                  <p>Jam Pulang: <strong className="font-mono text-amber-400">{attendanceData[activeCell.dateKey][activeCell.emp.id].checkOut}</strong></p>
                )}
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                onClick={() => handleClearCell(activeCell.emp.id, activeCell.dateKey)}
                className="text-xs text-rose-400 hover:underline font-bold cursor-pointer"
              >
                Hapus Absen
              </button>
              <button
                onClick={() => setActiveCell(null)}
                className="px-4 py-1.5 bg-slate-800 text-xs rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KARYAWAN */}
      {showAddEmp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddEmployee}
            className="bg-slate-900 border border-amber-500/40 p-6 rounded-2xl max-w-sm w-full shadow-2xl space-y-4 text-xs"
          >
            <h3 className="text-lg font-bold text-amber-400">Tambah Karyawan Baru</h3>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                placeholder="Cth: Dedi Mulyadi"
                value={newEmp.name}
                onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Jabatan / Divisi</label>
              <input
                type="text"
                placeholder="Cth: Operator Jahit"
                value={newEmp.role}
                onChange={(e) => setNewEmp({ ...newEmp, role: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddEmp(false)} className="px-4 py-2 bg-slate-800 rounded-xl cursor-pointer">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 bg-amber-400 text-slate-950 font-bold rounded-xl cursor-pointer">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
