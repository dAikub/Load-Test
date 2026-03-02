import { SharedArray } from 'k6/data';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
// 🟢 โหลดข้อมูล 100 mockup users จากไฟล์
const userData = new SharedArray('users', function () {
  return JSON.parse(open('./users.json'));
});
const timeoutRate = new Rate('timeout_rate');       // 👈 เพิ่มตรงนี้ (สำหรับเช็ค Timeout)
const error401Rate = new Rate('error_401_rate');




export const options = {
  stages: [
    { duration: '1m', target: 50 },  // Warm up: 0 -> 50 คน
    { duration: '3m', target: 100 }, // 50 - 100
    { duration: '20m', target: 100 },  // Load Test: แช่ 100 คน ยาว 20 นาที

  ],
  thresholds: {
    http_req_duration: ['p(100)<3000'], 
    // 3️⃣ ตั้งเกณฑ์: Timeout ห้ามเกิน 1% (เผื่อไว้)
    'timeout_rate': ['rate<0.01'], 
    
    // ส่วน 401 ยอมให้เป็น 100% ได้ (เพราะเราเทส Negative)
    'error_401_rate': ['rate==1.00'],
  },
};




export default function () {
  // ดึงข้อมูล user ตามลำดับ
  const user = userData[__VU % userData.length];

  // 🚩 ส่งเป็น URL ตามรูปแบบใน Burp
  const loginUrl = `https://quickpizza.grafana.com/api/admin/login?user=${user.username}&password=${user.password}`;

  // ยิง POST ไปที่ URL นั้น
  const res = http.post(loginUrl);
  
  timeoutRate.add(res.status === 0);

  // ถ้า status เป็น 401 -> บันทึกว่าเป็น True ลงใน error401Rate
  error401Rate.add(res.status === 401); 
  
  check(res, {
    'Passed 95% Handdle Faster than 30s 100 Users Load test ': (r) => r.status === 401,
  });
  //console.log(`❌ Virtual User: ${__VU} ${user.username}: ${res.status}`);
  // แสดงผลใน Console ถ้าต้องการเช็ค
  if (res.status === 0 ||res.status === 504 || res.status === 503 ) {
    console.log(`❌ Timeout/Network Error! User: ${user.username}`);
  } else if (res.status !== 401) {
    console.log(`⚠️ Unexpected Status: ${res.status}`);
  }

  sleep(1);
}
