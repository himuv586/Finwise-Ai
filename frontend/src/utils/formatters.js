// export const formatCurrency = (amount, currency = 'USD') => {
//   return new Intl.NumberFormat('en-US', {
//     style: 'currency',
//     currency,
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   }).format(amount || 0);
// };

// export const formatDate = (dateString) => {
//   if (!dateString) return '';
//   return new Date(dateString).toLocaleDateString('en-US', {
//     year: 'numeric',
//     month: 'short',
//     day: 'numeric',
//   });
// };

// export const formatPercent = (value) => {
//   return `${parseFloat(value || 0).toFixed(1)}%`;
// };

// export const getRiskColor = (label) => {
//   switch (label) {
//     case 'Stable': return '#7DFF9B';
//     case 'Moderate': return '#FFD250';
//     case 'High Risk': return '#FF6B6B';
//     default: return '#9CA3AF';
//   }
// };

// export const getCategoryColor = (category) => {
//   const colors = {
//     'Food & Dining': '#FF8C42',
//     'Transportation': '#6C63FF',
//     'Shopping': '#FF6B9D',
//     'Entertainment': '#4ECDC4',
//     'Healthcare': '#45B7D1',
//     'Housing': '#96CEB4',
//     'Subscriptions': '#DDA0DD',
//     'Income': '#7DFF9B',
//     'Education': '#F7DC6F',
//     'Travel': '#85C1E9',
//     'Finance': '#82E0AA',
//     'Other': '#9CA3AF',
//   };
//   return colors[category] || '#9CA3AF';
// };

// export const CATEGORIES = [
//   'Food & Dining',
//   'Transportation',
//   'Shopping',
//   'Entertainment',
//   'Healthcare',
//   'Housing',
//   'Subscriptions',
//   'Education',
//   'Travel',
//   'Finance',
//   'Other',
// ];


export const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

export const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatPercent = (value) => {
  return `${parseFloat(value || 0).toFixed(1)}%`;
};

export const getRiskColor = (label) => {
  switch (label) {
    case 'Stable': return '#7DFF9B';
    case 'Moderate': return '#FFD250';
    case 'High Risk': return '#FF6B6B';
    default: return '#9CA3AF';
  }
};

export const getCategoryColor = (category) => {
  const colors = {
    'Food & Dining': '#FF8C42',
    'Transportation': '#6C63FF',
    'Shopping': '#FF6B9D',
    'Entertainment': '#4ECDC4',
    'Healthcare': '#45B7D1',
    'Housing': '#96CEB4',
    'Subscriptions': '#DDA0DD',
    'Income': '#7DFF9B',
    'Education': '#F7DC6F',
    'Travel': '#85C1E9',
    'Finance': '#82E0AA',
    'Other': '#9CA3AF',
  };
  return colors[category] || '#9CA3AF';
};

export const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Housing',
  'Subscriptions',
  'Education',
  'Travel',
  'Finance',
  'Other',
];