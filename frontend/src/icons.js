import { CircleDollarSign, Coffee, Bus, Film, House, Pill, ShoppingBag, Utensils } from 'lucide-react';

// 카테고리 이름별 아이콘 (DB 기본 카테고리 이름과 같아야 함)
const CATEGORY_ICONS = {
  식비: Utensils,
  카페: Coffee,
  교통: Bus,
  생활: House,
  쇼핑: ShoppingBag,
  '문화/여가': Film,
  의료: Pill
};

// 모르는 카테고리나 미분류는 기본 아이콘을 사용함
export function getCategoryIcon(categoryName) {
  return CATEGORY_ICONS[categoryName] || CircleDollarSign;
}
