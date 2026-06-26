import { describe, expect, it, vi } from "vitest";
import { getWeeklyMealInfo, searchSchools } from "./neis";

function jsonResponse(payload) {
  return Promise.resolve({
    ok: true,
    json: () => Promise.resolve(payload),
  });
}

describe("NEIS API parsing", () => {
  it("schoolInfo[1].row에서 학교 행정표준코드를 파싱한다", async () => {
    const fetcher = vi.fn(() =>
      jsonResponse({
        schoolInfo: [
          { head: [{ list_total_count: 1 }, { RESULT: { CODE: "INFO-000" } }] },
          {
            row: [
              {
                ATPT_OFCDC_SC_CODE: "B10",
                SD_SCHUL_CODE: "7130197",
                SCHUL_NM: "오금중학교",
                ORG_RDNMA: "서울특별시 송파구 오금로35길 20",
              },
            ],
          },
        ],
      }),
    );

    const result = await searchSchools("B10", "오금중학교", fetcher);

    expect(result).toContainEqual(
      expect.objectContaining({ code: "7130197", name: "오금중학교" }),
    );
    expect(fetcher.mock.calls[0][0]).toContain("ATPT_OFCDC_SC_CODE=B10");
  });

  it("mealServiceDietInfo[1].row를 월요일부터 금요일까지 파싱한다", async () => {
    const fetcher = vi.fn((url) => {
      const ymd = new URL(url).searchParams.get("MLSV_YMD");
      return jsonResponse({
        mealServiceDietInfo: [
          { head: [{ list_total_count: 1 }, { RESULT: { CODE: "INFO-000" } }] },
          {
            row: [
              {
                SCHUL_NM: "오금중학교",
                MLSV_YMD: ymd,
                MMEAL_SC_NM: "중식",
                DDISH_NM: "쌀밥<br/>미역국 (5.6)<br/>김치 (9)",
                CAL_INFO: "700 Kcal",
              },
            ],
          },
        ],
      });
    });

    const result = await getWeeklyMealInfo("B10", "7130197", "2026-06-17", fetcher);

    expect(result).toHaveLength(5);
    expect(result[0].dishes).toEqual(["쌀밥", "미역국", "김치"]);
    expect(fetcher).toHaveBeenCalledTimes(5);
    for (const [url] of fetcher.mock.calls) {
      expect(url).toContain("SD_SCHUL_CODE=7130197");
      expect(url).toContain("MMEAL_SC_CODE=2");
      expect(url).toContain("MLSV_YMD=");
      expect(url).not.toContain("&YMD=");
    }
  });
});
