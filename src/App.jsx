import { useEffect, useMemo, useState } from "react";
import {
  getWeekdays,
  getWeeklyMealInfo,
  NeisApiError,
  searchSchools,
} from "./api/neis";
import { EDUCATION_OFFICES } from "./data/educationOffices";

const DAY_NAMES = ["월", "화", "수", "목", "금"];
const STORAGE_KEY = "teamsapp_meal:last-search";

function readLastSearch() {
  if (typeof window === "undefined") {
    return { officeCode: "B10", schoolQuery: "" };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { officeCode: "B10", schoolQuery: "" };
    }

    const parsed = JSON.parse(raw);
    const hasOffice = EDUCATION_OFFICES.some((office) => office.code === parsed?.officeCode);
    return {
      officeCode: hasOffice ? parsed.officeCode : "B10",
      schoolQuery: typeof parsed?.schoolQuery === "string" ? parsed.schoolQuery : "",
    };
  } catch {
    return { officeCode: "B10", schoolQuery: "" };
  }
}

function todayString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function displayDate(ymd) {
  return `${Number(ymd.slice(4, 6))}월 ${Number(ymd.slice(6, 8))}일`;
}

function weekLabel(dateValue) {
  const days = getWeekdays(dateValue);
  const format = (date) => `${date.getMonth() + 1}.${date.getDate()}`;
  return `${days[0].getFullYear()}년 ${format(days[0])} — ${format(days[4])}`;
}

function EmptyIllustration() {
  return (
    <div className="empty-illustration" aria-hidden="true">
      <div className="tray">
        <div className="tray-rice">●</div>
        <div className="tray-soup" />
        <div className="tray-side one" />
        <div className="tray-side two" />
        <div className="tray-side three" />
      </div>
      <span className="steam steam-one">~</span>
      <span className="steam steam-two">~</span>
    </div>
  );
}

export default function App() {
  const [officeCode, setOfficeCode] = useState(() => readLastSearch().officeCode);
  const [schoolQuery, setSchoolQuery] = useState(() => readLastSearch().schoolQuery);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [date, setDate] = useState(todayString);
  const [schools, setSchools] = useState([]);
  const [meals, setMeals] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loadingMeals, setLoadingMeals] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [mealMessage, setMealMessage] = useState("");

  const officeName = useMemo(
    () => EDUCATION_OFFICES.find((office) => office.code === officeCode)?.name ?? "",
    [officeCode],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          officeCode,
          schoolQuery,
        }),
      );
    } catch {
      // Ignore localStorage write failures (private mode or blocked storage).
    }
  }, [officeCode, schoolQuery]);

  const handleOfficeChange = (event) => {
    setOfficeCode(event.target.value);
    setSelectedSchool(null);
    setSchools([]);
    setMeals([]);
    setSearchMessage("");
    setMealMessage("");
  };

  const handleQueryChange = (event) => {
    setSchoolQuery(event.target.value);
    if (selectedSchool && event.target.value !== selectedSchool.name) {
      setSelectedSchool(null);
      setMeals([]);
    }
    setSearchMessage("");
  };

  const handleSearch = async (event) => {
    event?.preventDefault();
    if (!schoolQuery.trim()) {
      setSearchMessage("검색할 학교명을 입력해 주세요.");
      setSchools([]);
      return;
    }

    setSearching(true);
    setSearchMessage("");
    setSchools([]);
    try {
      const result = await searchSchools(officeCode, schoolQuery);
      setSchools(result);
      if (result.length === 0) {
        setSearchMessage("검색 결과가 없습니다. 교육청과 학교명을 확인해 주세요.");
      }
    } catch (error) {
      setSearchMessage(
        error instanceof NeisApiError
          ? error.message
          : "학교 검색 중 알 수 없는 오류가 발생했습니다.",
      );
    } finally {
      setSearching(false);
    }
  };

  const chooseSchool = (school) => {
    setSelectedSchool(school);
    setSchoolQuery(school.name);
    setSchools([]);
    setMeals([]);
    setSearchMessage("");
    setMealMessage("");
  };

  const handleMealSearch = async () => {
    if (!selectedSchool) {
      setMealMessage("먼저 학교를 검색한 뒤 목록에서 학교를 선택해 주세요.");
      setMeals([]);
      return;
    }

    setLoadingMeals(true);
    setMealMessage("");
    setMeals([]);
    try {
      const result = await getWeeklyMealInfo(
        selectedSchool.officeCode,
        selectedSchool.code,
        date,
      );
      setMeals(result);
      if (result.every((day) => day.dishes.length === 0)) {
        setMealMessage("선택한 주에는 등록된 중식 급식이 없습니다.");
      }
    } catch (error) {
      setMealMessage(
        error instanceof NeisApiError
          ? error.message
          : "급식 조회 중 알 수 없는 오류가 발생했습니다.",
      );
    } finally {
      setLoadingMeals(false);
    }
  };

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="/" aria-label="오늘도 냠냠 홈">
          <span className="brand-mark">냠</span>
          <span>
            <strong>오늘도 냠냠</strong>
            <small>우리 학교 주간 급식</small>
          </span>
        </a>
        <span className="neis-badge">NEIS OPEN API</span>
      </header>

      <section className="hero">
        <p className="eyebrow">이번 주 우리 학교 식단표</p>
        <h1>
          오늘 점심, <span>뭐가 나올까?</span>
        </h1>
        <p className="hero-copy">
          학교를 찾고 날짜를 고르면 월요일부터 금요일까지
          <br className="desktop-only" /> 한눈에 보여드려요.
        </p>

        <div className="search-panel">
          <div className="field office-field">
            <label htmlFor="office">시도교육청</label>
            <div className="select-wrap">
              <select id="office" value={officeCode} onChange={handleOfficeChange}>
                {EDUCATION_OFFICES.map((office) => (
                  <option key={office.code} value={office.code}>
                    {office.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form className="field school-field" onSubmit={handleSearch}>
            <label htmlFor="school">학교명</label>
            <div className="input-button">
              <input
                id="school"
                value={schoolQuery}
                onChange={handleQueryChange}
                placeholder="예: 오금중학교"
                autoComplete="off"
              />
              <button className="secondary-button" disabled={searching} type="submit">
                {searching ? "검색 중" : "학교 검색"}
              </button>
            </div>

            {schools.length > 0 && (
              <div className="school-results" role="listbox" aria-label="학교 검색 결과">
                {schools.map((school) => (
                  <button
                    type="button"
                    key={`${school.officeCode}-${school.code}`}
                    onClick={() => chooseSchool(school)}
                  >
                    <span>
                      <strong>{school.name}</strong>
                      <small>{school.address || officeName}</small>
                    </span>
                    <em>{school.kind || "학교"}</em>
                  </button>
                ))}
              </div>
            )}
            {searchMessage && <p className="field-message error">{searchMessage}</p>}
            {selectedSchool && (
              <p className="field-message selected">
                <span>✓</span> {selectedSchool.name} 선택됨
                <small>학교 코드 {selectedSchool.code}</small>
              </p>
            )}
          </form>

          <div className="field date-field">
            <label htmlFor="meal-date">조회 기준일</label>
            <input
              id="meal-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          <button
            className="primary-button"
            type="button"
            onClick={handleMealSearch}
            disabled={loadingMeals}
          >
            <span aria-hidden="true">⌕</span>
            {loadingMeals ? "급식 불러오는 중…" : "주간 급식 조회"}
          </button>
        </div>
      </section>

      <section className="meal-section" aria-live="polite">
        <div className="section-heading">
          <div>
            <p>{selectedSchool ? `${officeName} · ${selectedSchool.name}` : "주간 식단표"}</p>
            <h2>{weekLabel(date)}</h2>
          </div>
          {meals.length > 0 && (
            <span className="lunch-chip">
              <i /> 중식
            </span>
          )}
        </div>

        {mealMessage && <div className="notice">{mealMessage}</div>}

        {meals.length > 0 ? (
          <div className="meal-grid">
            {meals.map((meal, index) => (
              <article className={`meal-card ${meal.dishes.length ? "" : "empty"}`} key={meal.date}>
                <div className="card-date">
                  <span>{DAY_NAMES[index]}</span>
                  <div>
                    <strong>{displayDate(meal.date)}</strong>
                    <small>{meal.dishes.length ? "맛있는 점심" : "급식 정보 없음"}</small>
                  </div>
                </div>
                {meal.dishes.length > 0 ? (
                  <>
                    <ol>
                      {meal.dishes.map((dish) => (
                        <li key={dish}>{dish}</li>
                      ))}
                    </ol>
                    {meal.calories && <p className="calories">{meal.calories}</p>}
                  </>
                ) : (
                  <div className="no-meal">
                    <span>—</span>
                    <p>등록된 급식이 없어요</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <EmptyIllustration />
            <h3>학교를 선택하고 급식을 조회해 보세요</h3>
            <p>선택한 날짜가 포함된 주의 월–금 중식이 여기에 표시됩니다.</p>
          </div>
        )}
      </section>

      <footer>
        <p>나이스 교육정보 개방 포털의 공공데이터를 활용합니다.</p>
        <span>알레르기 정보는 식품명 뒤 숫자로 표시될 수 있습니다.</span>
      </footer>
    </main>
  );
}
