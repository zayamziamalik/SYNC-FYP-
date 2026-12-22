"""
Generate the single consolidated evaluation CSV.

This file flattens business inputs, business ML outputs, influencer inputs,
influencer ML outputs, and recommendation scores into one row per match.

Output: `final_evaluation_report.csv`
"""

import json
from pathlib import Path

import pandas as pd


def json_dump(value):
    if value is None or value == "":
        return ""
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def load_business_context(biz_json_path: Path) -> dict:
    biz_context = {}
    if not biz_json_path.exists():
        return biz_context

    with open(biz_json_path, "r", encoding="utf-8") as file_handle:
        biz_data = json.load(file_handle)

    for item in biz_data:
        name = item.get("business_name", "")
        prediction = item.get("prediction", {})
        processed = prediction.get("processed_data", {})
        biz_context[name] = {
            "business_description": item.get("description", ""),
            "business_budget_min": item.get("budget_min", ""),
            "business_budget_max": item.get("budget_max", ""),
            "business_target_niche": processed.get("top_niche", ""),
            "business_target_tier": processed.get("top_popularity", ""),
            "business_niche_probabilities": json_dump(prediction.get("niche_probabilities", {})),
            "business_popularity_probabilities": json_dump(prediction.get("popularity_probabilities", {})),
        }

    return biz_context


def load_influencer_context(inf_csv_path: Path) -> dict:
    if not inf_csv_path.exists():
        return {}

    df_inf = pd.read_csv(inf_csv_path)
    if df_inf.empty or "username" not in df_inf.columns:
        return {}

    return df_inf.set_index("username").to_dict("index")


def main():
    print("Generating consolidated final evaluation report...")

    eval_root = Path(__file__).resolve().parent
    rec_csv = eval_root / "recommendation" / "recommendation_results.csv"
    biz_json = eval_root / "business" / "business_predictions.json"
    inf_csv = eval_root / "influencer" / "influencer_predictions.csv"
    output_csv = eval_root / "final_evaluation_report.csv"

    if not rec_csv.exists():
        print(f"Error: recommendations not found at {rec_csv}")
        return

    df_recs = pd.read_csv(rec_csv)
    print(f"Loaded {len(df_recs)} recommendation rows.")

    biz_context = load_business_context(biz_json)
    print(f"Loaded context for {len(biz_context)} businesses.")

    inf_context = load_influencer_context(inf_csv)
    print(f"Loaded context for {len(inf_context)} influencers.")

    final_columns = [
        "business_name",
        "business_description",
        "business_budget_min",
        "business_budget_max",
        "business_budget",
        "business_target_niche",
        "business_target_tier",
        "business_niche_probabilities",
        "business_popularity_probabilities",
        "influencer_handle",
        "influencer_followers",
        "influencer_verified",
        "influencer_benchmark_tier",
        "influencer_biography",
        "influencer_recent_captions",
        "influencer_recent_hashtags",
        "influencer_avg_likes",
        "influencer_avg_comments",
        "influencer_engagement_rate",
        "influencer_quality_ratio",
        "influencer_estimated_price_min",
        "influencer_estimated_price_max",
        "influencer_predicted_niche",
        "influencer_predicted_popularity",
        "influencer_niche_confidence",
        "influencer_popularity_confidence",
        "influencer_niche_probabilities",
        "influencer_niche_top3",
        "influencer_popularity_top2",
        "influencer_niche_explanation",
        "influencer_tier_explanation",
        "rank",
        "match_score",
        "niche_score",
        "budget_score",
        "price_position",
        "recommendation_status",
        "parse_success",
        "response_time_s",
        "error",
        "quality_multiplier",
        "is_quality_adjusted",
        "base_price_per_1k",
        "comment_to_like_ratio",
        "has_biography",
        "has_captions",
        "has_hashtags",
    ]

    records = []
    for _, row in df_recs.iterrows():
        base_record = row.to_dict()
        business_name = base_record.get("business_name", "")
        influencer_handle = base_record.get("influencer_handle", "")

        merged = {
            "business_name": business_name,
            "business_description": "",
            "business_budget_min": "",
            "business_budget_max": "",
            "business_budget": base_record.get("business_budget", ""),
            "business_target_niche": base_record.get("business_niche", ""),
            "business_target_tier": "",
            "business_niche_probabilities": "",
            "business_popularity_probabilities": "",
            "influencer_handle": influencer_handle,
            "influencer_followers": base_record.get("influencer_followers", ""),
            "influencer_verified": "",
            "influencer_benchmark_tier": "",
            "influencer_biography": "",
            "influencer_recent_captions": "",
            "influencer_recent_hashtags": "",
            "influencer_avg_likes": "",
            "influencer_avg_comments": "",
            "influencer_engagement_rate": "",
            "influencer_quality_ratio": "",
            "influencer_estimated_price_min": "",
            "influencer_estimated_price_max": "",
            "influencer_predicted_niche": base_record.get("influencer_niche", ""),
            "influencer_predicted_popularity": base_record.get("influencer_tier", ""),
            "influencer_niche_confidence": "",
            "influencer_popularity_confidence": "",
            "influencer_niche_probabilities": "",
            "influencer_niche_top3": "",
            "influencer_popularity_top2": "",
            "influencer_niche_explanation": base_record.get("niche_explanation", ""),
            "influencer_tier_explanation": base_record.get("tier_explanation", ""),
            "rank": base_record.get("rank", ""),
            "match_score": base_record.get("match_score", ""),
            "niche_score": base_record.get("niche_score", ""),
            "budget_score": base_record.get("budget_score", ""),
            "price_position": base_record.get("price_position", ""),
            "recommendation_status": "selected",
            "parse_success": "",
            "response_time_s": "",
            "error": "",
            "quality_multiplier": "",
            "is_quality_adjusted": "",
            "base_price_per_1k": "",
            "comment_to_like_ratio": "",
            "has_biography": "",
            "has_captions": "",
            "has_hashtags": "",
        }

        if business_name in biz_context:
            merged.update(biz_context[business_name])

        if influencer_handle in inf_context:
            inf = inf_context[influencer_handle]
            merged.update(
                {
                    "influencer_followers": inf.get("followers", merged["influencer_followers"]),
                    "influencer_verified": inf.get("verified", ""),
                    "influencer_benchmark_tier": inf.get("benchmark_tier", ""),
                    "influencer_biography": inf.get("biography", ""),
                    "influencer_recent_captions": inf.get("recent_captions", ""),
                    "influencer_recent_hashtags": inf.get("recent_hashtags", ""),
                    "influencer_avg_likes": inf.get("avg_likes", ""),
                    "influencer_avg_comments": inf.get("avg_comments", ""),
                    "influencer_engagement_rate": inf.get("engagement_rate", ""),
                    "influencer_quality_ratio": inf.get("quality_ratio", ""),
                    "influencer_estimated_price_min": inf.get("estimated_price_min", ""),
                    "influencer_estimated_price_max": inf.get("estimated_price_max", ""),
                    "influencer_predicted_niche": inf.get("predicted_niche", merged["influencer_predicted_niche"]),
                    "influencer_predicted_popularity": inf.get("predicted_popularity", merged["influencer_predicted_popularity"]),
                    "influencer_niche_confidence": inf.get("niche_confidence", ""),
                    "influencer_popularity_confidence": inf.get("popularity_confidence", ""),
                    "influencer_niche_probabilities": json_dump(inf.get("niche_probabilities", {})),
                    "influencer_niche_top3": json_dump(inf.get("niche_top3", {})),
                    "influencer_popularity_top2": json_dump(inf.get("popularity_top2", {})),
                    "influencer_niche_explanation": inf.get("niche_classification_explanation", merged["influencer_niche_explanation"]),
                    "influencer_tier_explanation": inf.get("tier_classification_explanation", merged["influencer_tier_explanation"]),
                    "parse_success": inf.get("parse_success", ""),
                    "response_time_s": inf.get("response_time_s", ""),
                    "error": inf.get("error", ""),
                    "quality_multiplier": inf.get("quality_multiplier", ""),
                    "is_quality_adjusted": inf.get("is_quality_adjusted", ""),
                    "base_price_per_1k": inf.get("base_price_per_1k", ""),
                    "comment_to_like_ratio": inf.get("comment_to_like_ratio", ""),
                    "has_biography": inf.get("has_biography", ""),
                    "has_captions": inf.get("has_captions", ""),
                    "has_hashtags": inf.get("has_hashtags", ""),
                }
            )

        records.append({column: merged.get(column, "") for column in final_columns})

    df_final = pd.DataFrame(records, columns=final_columns)
    df_final.to_csv(output_csv, index=False)

    print(f"Saved final consolidated report to {output_csv}")
    print(f"Businesses: {df_final['business_name'].nunique()}")
    print(f"Rows: {len(df_final)}")


if __name__ == "__main__":
    main()
