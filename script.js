let transactions = [];
let balance = 0;
const balanceEl = document.getElementById('balance');
const incomeSummary = document.getElementById('incomeSummary');
const expenseSummary = document.getElementById('expenseSummary');
const transactionsList = document.getElementById('transactionsList');
const transactionForm = document.getElementById('transactionForm');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const filterType = document.getElementById('filterType');
const filterCategory = document.getElementById('filterCategory');
const searchInput = document.getElementById('searchInput');
const clearAllBtn = document.getElementById('clearAllBtn');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const themeToggle = document.getElementById('themeToggle');
const main = document.querySelector('main');

// Колір категорій
const categoryColors = {
  salary:'#27ae60',
  food:'#e67e22',
  entertainment:'#8e44ad',
  shopping:'#2980b9',
  other:'#7f8c8d'
};

let darkMode = false;

// Баланс з анімацією
function animateBalance(newBalance){
  const current = parseFloat(balanceEl.textContent.replace('₴','')) || 0;
  const diff = newBalance - current;
  const duration = 500;
  const stepTime = 20;
  let elapsed = 0;
  
  const timer = setInterval(()=>{
    elapsed += stepTime;
    const progress = Math.min(elapsed/duration,1);
    const value = current + diff*progress;
    balanceEl.textContent = `₴${value.toFixed(2)}`;
    if(progress===1) clearInterval(timer);
  }, stepTime);
}

// Оновлення UI
function updateUI(){
  // Список
  transactionsList.innerHTML='';
  const filtered = transactions.filter(t=>{
    return (filterType.value==='all'||t.type===filterType.value) &&
           (filterCategory.value==='all'||t.category===filterCategory.value) &&
           (t.description.toLowerCase().includes(searchInput.value.toLowerCase()));
  });
  filtered.forEach(t=>{
    const li=document.createElement('li');
    li.className='show';
    li.style.backgroundColor=t.type==='income'?categoryColors[t.category]:'#c0392b';
    li.innerHTML=`${t.description} - ₴${t.amount.toFixed(2)} <span class="delete-btn">×</span>`;
    const delBtn = li.querySelector('.delete-btn');
    delBtn.addEventListener('click',()=>{
      transactions = transactions.filter(tr=>tr!==t);
      if(t.type==='income') balance-=t.amount; else balance+=t.amount;
      li.classList.add('removing');
      setTimeout(updateUI,400);
    });
    transactionsList.appendChild(li);
  });

  // Підсумки
  const income = transactions.filter(t=>t.type==='income').reduce((a,b)=>a+b.amount,0);
  const expense = transactions.filter(t=>t.type==='expense').reduce((a,b)=>a+b.amount,0);
  animateBalance(income-expense);
  incomeSummary.textContent=`Дохід: ₴${income.toFixed(2)}`;
  expenseSummary.textContent=`Витрати: ₴${expense.toFixed(2)}`;

  updateCharts();
}

// Додавання транзакції
transactionForm.addEventListener('submit',e=>{
  e.preventDefault();
  const description=descriptionInput.value.trim();
  const amount=parseFloat(amountInput.value);
  const type=typeInput.value;
  const category=categoryInput.value;
  if(description && !isNaN(amount)){
    transactions.push({description,amount,type,category});
    type==='income'?balance+=amount:balance-=amount;
    descriptionInput.value=''; amountInput.value='';
    updateUI();
  }
});

// Фільтри та пошук
[filterType, filterCategory, searchInput].forEach(el=>{
  el.addEventListener('input',updateUI);
});

// Очистити все
clearAllBtn.addEventListener('click',()=>{
  transactions=[]; balance=0; updateUI();
});

// Темна/світла тема
themeToggle.addEventListener('click',()=>{
  darkMode = !darkMode;
  document.body.style.backgroundColor = darkMode?'#1e1e1e':'#f5f6fa';
  document.body.style.color = darkMode?'#eee':'#333';
  main.style.backgroundColor = darkMode?'#2c2c2c':'#fff';
  themeToggle.textContent = darkMode?'Тема: Темна':'Тема: Світла';
});

// Експорт CSV
exportBtn.addEventListener('click',()=>{
  const csvRows = [['description','amount','type','category'],...transactions.map(t=>[t.description,t.amount,t.type,t.category])];
  const csvData = csvRows.map(r=>r.join(',')).join('\n');
  const blob = new Blob([csvData], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='transactions.csv'; a.click();
  URL.revokeObjectURL(url);
});

// Імпорт CSV
importFile.addEventListener('change',function(e){
  const file=e.target.files[0];
  if(!file) return;
  const reader=new FileReader();
  reader.onload=function(event){
    const lines=event.target.result.split('\n').slice(1);
    const newTransactions=[];
    lines.forEach(line=>{
      if(line.trim()==='') return;
      const [description,amount,type,category]=line.split(',');
      const amt=parseFloat(amount);
      if(description && !isNaN(amt) && (type==='income'||type==='expense')){
        newTransactions.push({description,amount:amt,type,category});
        type==='income'?balance+=amt:balance-=amt;
      }
    });
    transactions.push(...newTransactions);
    updateUI();
    importFile.value='';
  }
  reader.readAsText(file);
});

// Графіки
const financeChart = new Chart(document.getElementById('financeChart'),{
  type:'bar',
  data:{labels:['Дохід','Витрати'],datasets:[{label:'Фінанси',data:[0,0],backgroundColor:['#2ecc71','#e74c3c']}]},
  options:{responsive:true,plugins:{legend:{display:false}}}
});

const pieChart = new Chart(document.getElementById('pieChart'),{
  type:'pie',
  data:{labels:Object.keys(categoryColors),datasets:[{data:[0,0,0,0,0],backgroundColor:Object.values(categoryColors)}]},
  options:{responsive:true,plugins:{legend:{display:false}}}
});

function updateCharts(){
  const incomeSum = transactions.filter(t=>t.type==='income').reduce((a,b)=>a+b.amount,0);
  const expenseSum = transactions.filter(t=>t.type==='expense').reduce((a,b)=>a+b.amount,0);
  financeChart.data.datasets[0].data=[incomeSum,expenseSum];
  financeChart.update();

  const catSums = Object.keys(categoryColors).map(cat=>transactions.filter(t=>t.category===cat).reduce((a,b)=>a+b.amount,0));
  pieChart.data.datasets[0].data=catSums;
  pieChart.update();

  const legendEl=document.getElementById('chartLegend');
  legendEl.innerHTML='';
  Object.keys(categoryColors).forEach((cat,i)=>{
    const div=document.createElement('div');
    div.style.display='flex'; div.style.alignItems='center'; div.style.gap='5px'; div.style.cursor='pointer';
    div.innerHTML=`<span style="display:inline-block;width:15px;height:15px;background:${categoryColors[cat]};border-radius:50%;"></span>${cat}`;
    legendEl.appendChild(div);
  });
}

// Початкове оновлення
updateUI();