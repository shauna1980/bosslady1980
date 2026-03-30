import os
import base64
import json
import logging
from typing import Dict, Any, List
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)

# DIY Project Database with Value Impact
DIY_PROJECTS = {
    "high_impact_low_cost": [
        {
            "project": "Paint Front Door",
            "difficulty": "EASY",
            "cost": "$50-$150",
            "time": "4-6 hours",
            "roi": "100%+",
            "value_added": "$200-$400",
            "buyer_appeal": "HIGH",
            "skills_needed": ["Basic painting"],
            "tools_needed": ["Brush/roller", "Painter's tape", "Sandpaper"],
            "curb_appeal_impact": "+15 points"
        },
        {
            "project": "Upgrade House Numbers",
            "difficulty": "VERY EASY",
            "cost": "$30-$80",
            "time": "1 hour",
            "roi": "200%+",
            "value_added": "$100-$200",
            "buyer_appeal": "MEDIUM",
            "skills_needed": ["None"],
            "tools_needed": ["Drill or screwdriver"],
            "curb_appeal_impact": "+8 points"
        },
        {
            "project": "Power Wash Exterior",
            "difficulty": "EASY",
            "cost": "$50-$100 (rental)",
            "time": "4-8 hours",
            "roi": "150%",
            "value_added": "$300-$500",
            "buyer_appeal": "HIGH",
            "skills_needed": ["Basic operation"],
            "tools_needed": ["Power washer (rent or buy)"],
            "curb_appeal_impact": "+20 points"
        },
        {
            "project": "Landscape Edging & Mulch",
            "difficulty": "EASY",
            "cost": "$100-$300",
            "time": "6-10 hours",
            "roi": "200%",
            "value_added": "$400-$800",
            "buyer_appeal": "VERY HIGH",
            "skills_needed": ["Basic landscaping"],
            "tools_needed": ["Shovel", "Edger", "Wheelbarrow"],
            "curb_appeal_impact": "+25 points"
        },
        {
            "project": "Replace Mailbox",
            "difficulty": "EASY",
            "cost": "$40-$150",
            "time": "2-3 hours",
            "roi": "100%",
            "value_added": "$100-$250",
            "buyer_appeal": "MEDIUM",
            "skills_needed": ["Basic assembly"],
            "tools_needed": ["Post digger", "Level", "Concrete"],
            "curb_appeal_impact": "+10 points"
        }
    ],
    
    "medium_impact_affordable": [
        {
            "project": "Paint Interior Walls (Neutral Colors)",
            "difficulty": "MODERATE",
            "cost": "$200-$500 per room",
            "time": "1-2 days per room",
            "roi": "107%",
            "value_added": "$1,000-$3,000",
            "buyer_appeal": "VERY HIGH",
            "skills_needed": ["Painting", "Taping"],
            "tools_needed": ["Rollers", "Brushes", "Drop cloths", "Tape"],
            "curb_appeal_impact": "N/A (interior)"
        },
        {
            "project": "Update Light Fixtures",
            "difficulty": "MODERATE",
            "cost": "$150-$400",
            "time": "4-6 hours",
            "roi": "80%",
            "value_added": "$300-$600",
            "buyer_appeal": "MEDIUM-HIGH",
            "skills_needed": ["Basic electrical"],
            "tools_needed": ["Screwdriver", "Wire nuts", "Voltage tester"],
            "curb_appeal_impact": "+5 points (if exterior)"
        },
        {
            "project": "Replace Cabinet Hardware",
            "difficulty": "EASY",
            "cost": "$100-$250",
            "time": "2-4 hours",
            "roi": "90%",
            "value_added": "$200-$400",
            "buyer_appeal": "MEDIUM",
            "skills_needed": ["None"],
            "tools_needed": ["Drill", "Screwdriver"],
            "curb_appeal_impact": "N/A (interior)"
        },
        {
            "project": "Install Kitchen Backsplash (Peel & Stick)",
            "difficulty": "MODERATE",
            "cost": "$150-$400",
            "time": "6-8 hours",
            "roi": "70%",
            "value_added": "$300-$700",
            "buyer_appeal": "MEDIUM-HIGH",
            "skills_needed": ["Measuring", "Cutting"],
            "tools_needed": ["Level", "Utility knife", "Measuring tape"],
            "curb_appeal_impact": "N/A (interior)"
        },
        {
            "project": "Add Outdoor Lighting (Solar or Low Voltage)",
            "difficulty": "EASY-MODERATE",
            "cost": "$100-$300",
            "time": "4-6 hours",
            "roi": "100%",
            "value_added": "$200-$500",
            "buyer_appeal": "HIGH",
            "skills_needed": ["Basic wiring (low voltage)"],
            "tools_needed": ["Shovel", "Wire cutters", "Connectors"],
            "curb_appeal_impact": "+18 points"
        }
    ],
    
    "landscaping_curb_appeal": [
        {
            "project": "Plant Flowers/Shrubs Near Entry",
            "difficulty": "EASY",
            "cost": "$50-$200",
            "time": "3-5 hours",
            "roi": "200%+",
            "value_added": "$200-$600",
            "buyer_appeal": "VERY HIGH",
            "skills_needed": ["Basic planting"],
            "tools_needed": ["Shovel", "Garden gloves"],
            "curb_appeal_impact": "+30 points",
            "best_plants": ["Hostas", "Hydrangeas", "Boxwoods", "Petunias"]
        },
        {
            "project": "Trim Trees & Bushes",
            "difficulty": "EASY",
            "cost": "$0-$50",
            "time": "2-4 hours",
            "roi": "INFINITE (free if DIY)",
            "value_added": "$200-$400",
            "buyer_appeal": "MEDIUM",
            "skills_needed": ["Pruning basics"],
            "tools_needed": ["Pruning shears", "Ladder"],
            "curb_appeal_impact": "+12 points"
        },
        {
            "project": "Seed/Sod Bare Lawn Spots",
            "difficulty": "EASY",
            "cost": "$30-$150",
            "time": "2-3 hours + watering",
            "roi": "150%",
            "value_added": "$100-$300",
            "buyer_appeal": "MEDIUM-HIGH",
            "skills_needed": ["Basic lawn care"],
            "tools_needed": ["Rake", "Spreader"],
            "curb_appeal_impact": "+15 points"
        }
    ]
}


async def analyze_curb_appeal(image_path: str) -> Dict[str, Any]:
    """
    AI-powered curb appeal analysis from exterior photo.
    
    Analyzes:
    - Lawn condition
    - Paint/siding condition
    - Landscaping quality
    - Entry appeal
    - Symmetry
    - Cleanliness
    - Overall maintenance
    
    Returns:
    - Curb appeal score (0-100)
    - Detailed breakdown
    - Specific improvement recommendations
    """
    
    try:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY not set")
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        prompt = """You are a real estate expert analyzing a property's CURB APPEAL - how attractive it looks from the street.

Rate the following elements on a scale of 0-10:

1. **Lawn Condition** (grass health, bare spots, weeds, edging)
2. **Landscaping** (plants, flowers, shrubs, trees, mulch, design)
3. **Entry Appeal** (front door, porch, steps, welcome feeling)
4. **Paint/Siding** (condition, color, peeling, dirt, fading)
5. **Roof Condition** (visible damage, stains, missing shingles)
6. **Driveway/Walkway** (cracks, stains, weeds, condition)
7. **Windows** (clean, screens, shutters, condition)
8. **Symmetry & Balance** (visual harmony, proportions)
9. **Cleanliness** (clutter, maintenance, overall tidiness)
10. **Lighting** (fixtures visible, placement, style)

For each element, provide:
- Score (0-10)
- Current condition description
- Issues identified
- Specific improvement recommendation

Then calculate OVERALL CURB APPEAL SCORE (0-100) based on weighted average:
- Landscaping: 25%
- Entry Appeal: 20%
- Paint/Siding: 15%
- Lawn: 15%
- Cleanliness: 10%
- Other elements: 15%

Format as JSON:
{{
    "curb_appeal_score": 0-100,
    "grade": "A+/A/B+/B/C/D/F",
    "first_impression": "Buyer's likely first reaction",
    "elements": {{
        "lawn": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "landscaping": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "entry": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "paint": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "roof": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "driveway": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "windows": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "symmetry": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "cleanliness": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}},
        "lighting": {{"score": 0-10, "condition": "", "issues": [], "recommendation": ""}}
    }},
    "top_3_improvements": [
        {{"project": "", "impact": "HIGH/MEDIUM/LOW", "cost": "", "diy_friendly": true/false}}
    ],
    "quick_wins": ["Easy improvements under $200 that add immediate appeal"],
    "value_impact": "How curb appeal affects property value (percentage)"
}}"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id="curb_appeal_analysis",
            system_message="You are a real estate expert specializing in property curb appeal and value optimization."
        )
        
        user_message = UserMessage(
            text=prompt,
            file_contents=[ImageContent(image_data)]
        )
        
        response_text = await chat.send_message(user_message)
        
        try:
            analysis = json.loads(response_text)
        except json.JSONDecodeError:
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            if start_idx != -1 and end_idx > start_idx:
                analysis = json.loads(response_text[start_idx:end_idx])
            else:
                logger.error(f"Failed to parse: {response_text}")
                analysis = {"error": "Failed to parse analysis"}
        
        return analysis
    
    except Exception as e:
        logger.error(f"Curb appeal analysis error: {str(e)}")
        return {"error": str(e)}


def get_diy_recommendations(
    property_analysis: Dict,
    curb_appeal_score: Dict,
    budget: int = 1000,
    skill_level: str = "beginner"
) -> Dict[str, Any]:
    """
    Generate personalized DIY project recommendations based on:
    - Property condition
    - Curb appeal analysis
    - Budget
    - Skill level
    
    Returns prioritized list with ROI calculations
    """
    
    recommendations = []
    
    # Filter projects by budget and skill level
    all_projects = []
    for category in DIY_PROJECTS.values():
        all_projects.extend(category)
    
    # Parse budget and filter
    for project in all_projects:
        cost_range = project["cost"].replace("$", "").replace(" (rental)", "")
        try:
            max_cost = int(cost_range.split("-")[1]) if "-" in cost_range else int(cost_range)
            if max_cost <= budget:
                # Calculate priority score
                priority_score = 0
                
                # High ROI = higher priority
                if "200%" in project["roi"] or "INFINITE" in project["roi"]:
                    priority_score += 30
                elif "100%" in project["roi"]:
                    priority_score += 20
                
                # High buyer appeal = higher priority
                if project["buyer_appeal"] == "VERY HIGH":
                    priority_score += 25
                elif project["buyer_appeal"] == "HIGH":
                    priority_score += 20
                
                # Curb appeal impact = higher priority
                if "curb_appeal_impact" in project and project["curb_appeal_impact"] != "N/A (interior)":
                    impact = int(project["curb_appeal_impact"].replace("+", "").replace(" points", ""))
                    priority_score += impact
                
                # Easy projects = higher priority for beginners
                if skill_level == "beginner" and project["difficulty"] in ["VERY EASY", "EASY"]:
                    priority_score += 15
                
                project["priority_score"] = priority_score
                recommendations.append(project)
        
        except:
            continue
    
    # Sort by priority score
    recommendations.sort(key=lambda x: x.get("priority_score", 0), reverse=True)
    
    return {
        "budget": f"${budget}",
        "skill_level": skill_level,
        "recommended_projects": recommendations[:10],
        "total_value_potential": calculate_total_value(recommendations[:10]),
        "estimated_completion_time": calculate_total_time(recommendations[:10]),
        "diy_savings_vs_hiring_pro": "60-80% savings on labor"
    }


def calculate_total_value(projects: List[Dict]) -> str:
    """Calculate total potential value increase from projects"""
    total_min = 0
    total_max = 0
    
    for project in projects:
        value_str = project.get("value_added", "$0-$0")
        try:
            values = value_str.replace("$", "").replace(",", "").split("-")
            total_min += int(values[0])
            total_max += int(values[1]) if len(values) > 1 else int(values[0])
        except:
            continue
    
    return f"${total_min:,}-${total_max:,}"


def calculate_total_time(projects: List[Dict]) -> str:
    """Estimate total time for all projects"""
    total_hours = 0
    
    for project in projects:
        time_str = project.get("time", "0 hours")
        try:
            if "day" in time_str:
                days = int(time_str.split("-")[1].split(" ")[0]) if "-" in time_str else int(time_str.split(" ")[0])
                total_hours += days * 8
            else:
                hours = int(time_str.split("-")[1].split(" ")[0]) if "-" in time_str else int(time_str.split(" ")[0])
                total_hours += hours
        except:
            continue
    
    if total_hours >= 8:
        days = total_hours // 8
        remaining_hours = total_hours % 8
        return f"{days} days, {remaining_hours} hours"
    else:
        return f"{total_hours} hours"
