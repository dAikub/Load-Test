import http from "k6/http";
import { check, sleep } from "k6";

// -----------------------------------------------------------------------
// 1. ส่วนตั้งค่าการทดสอบ (Configuration)
// -----------------------------------------------------------------------
export const options = {
  stages: [
    { duration: "1m", target: 50 }, // Warm up
    { duration: "1m", target: 100 },
    // { duration: "1m", target: 50 }, // Warm up
    // { duration: "1m", target: 400 }, // Spike
    // { duration: "1m", target: 1000 }, // Spike
    // { duration: "4m", target: 1000 },
    // { duration: "2m", target: 750 },
    // { duration: "1m", target: 50 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<3000"],
    http_req_failed: ["rate<0.01"],
  },
};

// -----------------------------------------------------------------------
// 2. ส่วนจำลองพฤติกรรมผู้ใช้ (User Scenario)
// -----------------------------------------------------------------------
export default function () {
  const url = "https://quickpizza.grafana.com/api/pizza";

  // ข้อมูลที่จะส่ง
  const payload = JSON.stringify({
    maxCaloriesPerSlice: 10000,
    mustBeVegetarian: false,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 1000,
    minNumberOfToppings: 2,
    customName: "",
  });

  const params = {
    headers: {
      "Content-Type": "application/json",
      Host: "quickpizza.grafana.com",
      Authorization: "Token npWeyhVWNqRWePjh",
    },
  };

  // ยิง POST
  const res = http.post(url, payload, params);
  //console.log(res.body)
  if (res.status !== 200 && res.status !== 201) {
    console.log(`❌ สั่งไม่ผ่าน! Status: ${res.status}`);
    console.log(`💬 Server ตอบว่า: ${res.body}`);
  }

  // ตรวจสอบผลx
  check(res, {
    // เช็คว่าผ่าน (200 OK หรือ 201 Created)
    "All Request status is 200 or 201": (r) =>
      r.status === 200 || r.status === 201,

    // เช็คว่าได้ข้อมูลกลับมาจริง (API ตอบกลับเป็น JSON ไม่ใช่ HTML)
    "pizza created": (r) => r.body.length > 0,
  });

  sleep(1);
}
