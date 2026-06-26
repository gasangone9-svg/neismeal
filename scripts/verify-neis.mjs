import { getWeeklyMealInfo, searchSchools } from "../src/api/neis.js";

const officeCode = "B10";
const expectedSchoolCode = "7130197";
const schoolName = "오금중학교";
const baseDate = process.argv[2] || "2026-06-17";

const schools = await searchSchools(officeCode, schoolName);
const matchedSchool = schools.find(
  (school) => school.code === expectedSchoolCode && school.name === schoolName,
);

if (!matchedSchool) {
  throw new Error(
    `검색 결과에서 ${schoolName}(${expectedSchoolCode})을 찾지 못했습니다: ${JSON.stringify(schools)}`,
  );
}

console.log("학교 검색 확인:", {
  officeCode: matchedSchool.officeCode,
  code: matchedSchool.code,
  name: matchedSchool.name,
});

const meals = await getWeeklyMealInfo(officeCode, expectedSchoolCode, baseDate);
if (!Array.isArray(meals) || meals.length !== 5) {
  throw new Error("주간 급식 결과가 월–금 5개 배열이 아닙니다.");
}

console.log(
  "주간 급식 확인:",
  meals.map((meal) => ({
    date: meal.date,
    dishCount: meal.dishes.length,
    parsedFromRow: Boolean(meal.raw),
  })),
);
