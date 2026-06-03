let items = [];
let transactions = [];
let dragContext = { item: null, type: null };
let draggedItem = null;
let currentSearchTerm = '';
let currentFilter = 'all'; // 'all', 'masuk', 'keluar'
let currentCategoryFilter = 'all';

const validUsername = "Rahmi";
const validPassword = "25032009";

// ==================== TAB NAVIGATION ====================
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('tab-active');
        btn.classList.add('text-gray-400');
    });
    
    document.getElementById(`tab-${tabName}-content`).classList.remove('hidden');
    document.getElementById(`tab-${tabName}`).classList.add('tab-active');
    document.getElementById(`tab-${tabName}`).classList.remove('text-gray-400');
    
    if (tabName === 'transaction') {
        renderTransactions();
    }
    if (tabName === 'report') {
        generateReport();
    }
}

// ==================== LOGIN/LOGOUT ====================
function handleLogin() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (username === validUsername && password === validPassword) {
        document.getElementById('login-section').classList.add('hidden');
        document.getElementById('dashboard-section').classList.remove('hidden');
        loadFromStorage();
        loadTransactionsFromStorage();
        renderTable();
        updateStats();
        updateZoneCounters();
        updateCategoryFilter();
        generateReport();
    } else {
        showToast('Gagal masuk! username: Rahmi, password: 25032009', 'error');
    }
}

function handleLogout() {
    document.getElementById('login-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// ==================== FITUR FILTER & SEARCHING ====================
function updateCategoryFilter() {
    const select = document.getElementById('filter-category');
    if (!select) return;
    
    const categories = [...new Set(items.map(item => item.category))];
    select.innerHTML = '<option value="all">Semua Kategori</option>';
    categories.forEach(cat => {
        select.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
    select.value = currentCategoryFilter;
}

function setQuickFilter(type) {
    currentFilter = type;
    
    // Update UI tombol
    document.querySelectorAll('[id^="filter-"]').forEach(btn => {
        btn.classList.remove('bg-cyan-500/30', 'text-white');
        btn.classList.add('bg-cyan-500/20', 'text-cyan-400');
    });
    
    if (type === 'all') {
        document.getElementById('filter-all').classList.remove('bg-cyan-500/20', 'text-cyan-400');
        document.getElementById('filter-all').classList.add('bg-cyan-500/30', 'text-white');
    } else if (type === 'masuk') {
        document.getElementById('filter-masuk').classList.remove('bg-emerald-500/20', 'text-emerald-400');
        document.getElementById('filter-masuk').classList.add('bg-emerald-500/30', 'text-white');
    } else if (type === 'keluar') {
        document.getElementById('filter-keluar').classList.remove('bg-rose-500/20', 'text-rose-400');
        document.getElementById('filter-keluar').classList.add('bg-rose-500/30', 'text-white');
    }
    
    renderTable();
}

function filterItems() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    currentSearchTerm = searchTerm;
    const categoryFilter = document.getElementById('filter-category').value;
    currentCategoryFilter = categoryFilter;
    
    renderTable();
    
    const infoDiv = document.getElementById('search-result-info');
    if (searchTerm) {
        const filtered = getFilteredItems();
        infoDiv.innerHTML = `🔍 Menampilkan ${filtered.length} dari ${items.length} barang untuk "${searchTerm}"`;
        infoDiv.classList.remove('hidden');
    } else {
        infoDiv.classList.add('hidden');
    }
}

function getFilteredItems() {
    let filtered = [...items];
    
    // Filter berdasarkan search term
    if (currentSearchTerm) {
        filtered = filtered.filter(item => 
            item.name.toLowerCase().includes(currentSearchTerm) ||
            item.category.toLowerCase().includes(currentSearchTerm)
        );
    }
    
    // Filter berdasarkan kategori
    if (currentCategoryFilter !== 'all') {
        filtered = filtered.filter(item => item.category === currentCategoryFilter);
    }
    
    // Filter berdasarkan stok (quick filter)
    if (currentFilter === 'masuk') {
        filtered = filtered.filter(item => item.stock > 0);
    } else if (currentFilter === 'keluar') {
        filtered = filtered.filter(item => item.stock === 0);
    }
    
    return filtered;
}

function highlightText(text, searchTerm) {
    if (!searchTerm) return escapeHtml(text);
    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return escapeHtml(text).replace(regex, '<span class="highlight">$1</span>');
}

function clearSearch() {
    document.getElementById('search-input').value = '';
    currentSearchTerm = '';
    filterItems();
}

// ==================== MODAL ====================
function toggleModal(show) {
    const modal = document.getElementById('modal-input');
    if (show) {
        modal.classList.remove('hidden');
        document.getElementById('stock-form').reset();
    } else {
        modal.classList.add('hidden');
    }
}

// Modal untuk memilih item saat klik zona (ID OTOMATIS sudah di handle dengan Date.now())
function openItemSelectionModal(type) {
    if (items.length === 0) {
        showToast('Tidak ada barang. Tambah barang terlebih dahulu!', 'error');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
        <div class="bg-[#0f172a] rounded-xl border border-gray-700 shadow-2xl w-full max-w-md p-4 md:p-6">
            <h2 class="text-lg md:text-xl font-bold code-font mb-3 md:mb-4 ${type === 'masuk' ? 'text-emerald-400' : 'text-rose-400'}">
                ${type === 'masuk' ? 'TAMBAH BARANG MASUK' : 'TAMBAH BARANG KELUAR'}
            </h2>
            <div class="mb-3 md:mb-4">
                <label class="block text-gray-400 text-xs md:text-sm font-mono mb-1 md:mb-2">[pilih_barang]</label>
                <select id="select-item" class="code-font w-full p-2 md:p-3 bg-[#1e293b] border border-gray-700 rounded-lg focus:outline-none focus:border-cyan-500 text-white text-sm">
                    <option value="">-- pilih barang --</option>
                    ${items.map(item => `<option value="${item.id}">${escapeHtml(item.name)} (stok: ${item.stock} unit)</option>`).join('')}
                </select>
            </div>
            <div class="mb-3 md:mb-4">
                <label class="block text-gray-400 text-xs md:text-sm font-mono mb-1 md:mb-2">[jumlah]</label>
                <input type="number" id="modal-qty" required min="1" class="code-font w-full p-2 md:p-3 bg-[#1e293b] border border-gray-700 rounded-lg focus:outline-none focus:border-cyan-500 text-white text-sm">
            </div>
            <div class="flex justify-end gap-2 md:gap-3">
                <button onclick="this.closest('.fixed').remove()" class="bg-gray-700 text-gray-300 px-3 md:px-4 py-1.5 md:py-2 rounded-lg hover:bg-gray-600 transition font-mono text-xs md:text-sm">
                    batal
                </button>
                <button id="confirm-selection-btn" class="bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-3 md:px-4 py-1.5 md:py-2 rounded-lg hover:shadow-lg transition font-mono text-xs md:text-sm">
                    konfirmasi
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    const confirmBtn = modal.querySelector('#confirm-selection-btn');
    const qtyInput = modal.querySelector('#modal-qty');
    const selectItem = modal.querySelector('#select-item');
    
    confirmBtn.addEventListener('click', function() {
        const selectedId = parseInt(selectItem.value);
        const qty = parseInt(qtyInput.value);
        
        if (!selectedId) {
            showToast('Pilih barang terlebih dahulu!', 'error');
            return;
        }
        
        if (isNaN(qty) || qty <= 0) {
            showToast('Jumlah harus lebih dari 0', 'error');
            return;
        }
        
        const itemIndex = items.findIndex(i => i.id === selectedId);
        
        if (itemIndex === -1) {
            showToast('Item tidak ditemukan', 'error');
            modal.remove();
            return;
        }
        
        if (type === 'keluar' && items[itemIndex].stock < qty) {
            showToast(`Stok tidak cukup! tersedia: ${items[itemIndex].stock} unit`, 'error');
            return;
        }
        
        const oldStock = items[itemIndex].stock;
        
        if (type === 'masuk') {
            items[itemIndex].stock += qty;
            addTransaction(items[itemIndex].name, 'masuk', qty, oldStock, items[itemIndex].stock);
            showToast(`✅ ${items[itemIndex].name} +${qty} unit (stok: ${oldStock} → ${items[itemIndex].stock})`, 'success');
        } else {
            items[itemIndex].stock -= qty;
            addTransaction(items[itemIndex].name, 'keluar', qty, oldStock, items[itemIndex].stock);
            showToast(`📤 ${items[itemIndex].name} -${qty} unit (stok: ${oldStock} → ${items[itemIndex].stock})`, 'info');
        }
        
        saveToStorage();
        saveTransactionsToStorage();
        renderTable();
        updateStats();
        updateZoneCounters();
        renderTransactions();
        updateCategoryFilter();
        modal.remove();
    });
    
    qtyInput.value = '1';
}

// Event listener form tambah barang
document.getElementById('stock-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('item-name').value;
    const category = document.getElementById('item-category').value || 'Tidak Berkategori';
    const stock = parseInt(document.getElementById('item-stock').value);
    
    // ID OTOMATIS menggunakan Date.now()
    const newItem = {
        id: Date.now(),
        name: name,
        category: category,
        stock: stock
    };
    
    items.push(newItem);
    saveToStorage();
    updateCategoryFilter();
    renderTable();
    updateStats();
    toggleModal(false);
    showToast(`Barang "${name}" berhasil ditambahkan`, 'success');
});

// ==================== RENDER TABLE (DENGAN SEARCHING & FILTER) ====================
function renderTable() {
    const tbody = document.getElementById('inventory-list');
    tbody.innerHTML = '';
    
    const filteredItems = getFilteredItems();
    
    if (filteredItems.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center p-6 md:p-8 text-gray-500 font-mono text-xs md:text-sm">
                    ${items.length === 0 ? 'belum ada data barang. tambah barang baru!' : 'tidak ada barang yang sesuai dengan pencarian'}
                </td>
            </tr>
        `;
        return;
    }
    
    filteredItems.forEach(item => {
        const row = tbody.insertRow();
        row.className = 'border-b border-gray-800 hover:bg-[#1a1f35] transition-colors';
        row.setAttribute('data-id', item.id);
        row.setAttribute('draggable', 'true');
        row.setAttribute('data-name', item.name);
        row.setAttribute('data-stock', item.stock);
        row.addEventListener('dragstart', handleDragStart);
        row.addEventListener('dragend', handleDragEnd);
        
        const highlightedName = highlightText(item.name, currentSearchTerm);
        const highlightedCategory = highlightText(item.category, currentSearchTerm);
        
        row.innerHTML = `
            <td class="p-3 md:p-4">
                <svg class="w-4 h-4 md:w-5 md:h-5 text-gray-500 cursor-grab" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8h16M4 16h16"></path>
                </svg>
            </td>
            <td class="p-3 md:p-4 text-white font-mono text-xs md:text-sm">${highlightedName}</td>
            <td class="p-3 md:p-4 text-gray-400 font-mono text-[10px] md:text-xs">${highlightedCategory}</td>
            <td class="p-3 md:p-4 ${item.stock === 0 ? 'text-rose-400' : 'text-cyan-400'} font-mono text-xs md:text-sm font-bold">${item.stock} unit</td>
            <td class="p-3 md:p-4">
                <button onclick="deleteItem(${item.id})" class="text-red-400 hover:text-red-300 transition text-[10px] md:text-xs font-mono">
                    hapus
                </button>
            </td>
        `;
    });
}

function renderTransactions() {
    const tbody = document.getElementById('transactions-list');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center p-6 md:p-8 text-gray-500 font-mono text-xs md:text-sm">
                    belum ada transaksi. drag item ke zone atau klik zone untuk mulai transaksi!
                </td>
            </tr>
        `;
        return;
    }
    
    transactions.forEach(trans => {
        const row = tbody.insertRow();
        row.className = 'border-b border-gray-800';
        const time = new Date(trans.timestamp).toLocaleTimeString('id-ID');
        const typeClass = trans.type === 'masuk' ? 'text-emerald-400' : 'text-rose-400';
        const typeText = trans.type === 'masuk' ? 'MASUK' : 'KELUAR';
        
        row.innerHTML = `
            <td class="p-2 md:p-3 text-gray-400 font-mono text-[10px] md:text-xs">${trans.date} ${time}</td>
            <td class="p-2 md:p-3 text-white font-mono text-xs md:text-sm">${escapeHtml(trans.itemName)}</td>
            <td class="p-2 md:p-3 ${typeClass} font-mono text-[10px] md:text-xs font-bold">${typeText}</td>
            <td class="p-2 md:p-3 text-white font-mono text-xs md:text-sm">${trans.quantity} unit</td>
            <td class="p-2 md:p-3 text-gray-400 font-mono text-[10px] md:text-xs">${trans.oldStock} unit</td>
            <td class="p-2 md:p-3 text-cyan-400 font-mono text-[10px] md:text-xs">${trans.newStock} unit</td>
        `;
    });
}

// ==================== DRAG & DROP ====================
function handleDragStart(e) {
    const row = e.target.closest('tr');
    if (!row) return;
    const id = parseInt(row.getAttribute('data-id'));
    draggedItem = items.find(i => i.id === id);
    if (draggedItem) {
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: draggedItem.id, name: draggedItem.name, stock: draggedItem.stock }));
        e.dataTransfer.effectAllowed = 'copy';
        row.style.opacity = '0.5';
    }
}

function handleDragEnd(e) {
    const row = e.target.closest('tr');
    if (row) row.style.opacity = '1';
    draggedItem = null;
    document.querySelectorAll('.drag-over-masuk, .drag-over-keluar').forEach(el => {
        el.classList.remove('drag-over-masuk', 'drag-over-keluar');
    });
}

function setupDropZones() {
    const dropzoneMasuk = document.getElementById('dropzone-masuk');
    const dropzoneKeluar = document.getElementById('dropzone-keluar');
    
    // Zona Masuk
    dropzoneMasuk.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzoneMasuk.classList.add('drag-over-masuk');
    });
    
    dropzoneMasuk.addEventListener('dragleave', () => {
        dropzoneMasuk.classList.remove('drag-over-masuk');
    });
    
    dropzoneMasuk.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzoneMasuk.classList.remove('drag-over-masuk');
        
        let itemData;
        try {
            const rawData = e.dataTransfer.getData('text/plain');
            itemData = JSON.parse(rawData);
        } catch {
            if (draggedItem) {
                itemData = { id: draggedItem.id, name: draggedItem.name, stock: draggedItem.stock };
            }
        }
        
        if (itemData) {
            const item = items.find(i => i.id === itemData.id);
            if (item) {
                openDragModal(item, 'masuk');
            } else {
                showToast('Item tidak ditemukan', 'error');
            }
        }
    });
    
    dropzoneMasuk.addEventListener('click', () => {
        openItemSelectionModal('masuk');
    });
    
    // Zona Keluar
    dropzoneKeluar.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzoneKeluar.classList.add('drag-over-keluar');
    });
    
    dropzoneKeluar.addEventListener('dragleave', () => {
        dropzoneKeluar.classList.remove('drag-over-keluar');
    });
    
    dropzoneKeluar.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzoneKeluar.classList.remove('drag-over-keluar');
        
        let itemData;
        try {
            const rawData = e.dataTransfer.getData('text/plain');
            itemData = JSON.parse(rawData);
        } catch {
            if (draggedItem) {
                itemData = { id: draggedItem.id, name: draggedItem.name, stock: draggedItem.stock };
            }
        }
        
        if (itemData) {
            const item = items.find(i => i.id === itemData.id);
            if (item) {
                openDragModal(item, 'keluar');
            } else {
                showToast('Item tidak ditemukan', 'error');
            }
        }
    });
    
    dropzoneKeluar.addEventListener('click', () => {
        openItemSelectionModal('keluar');
    });
}

function openDragModal(item, type) {
    dragContext = { item: item, type: type };
    const modal = document.getElementById('modal-drag-qty');
    const title = document.getElementById('drag-modal-title');
    const itemNameSpan = document.getElementById('drag-item-name');
    const qtyInput = document.getElementById('drag-qty');
    
    title.textContent = type === 'masuk' ? 'BARANG MASUK' : 'BARANG KELUAR';
    title.className = `text-lg md:text-xl font-bold code-font mb-3 md:mb-4 ${type === 'masuk' ? 'text-emerald-400' : 'text-rose-400'}`;
    itemNameSpan.innerHTML = `<span class="text-white">${escapeHtml(item.name)}</span><br><span class="text-gray-500 text-xs">stok saat ini: ${item.stock} unit</span>`;
    qtyInput.value = '1';
    qtyInput.min = '1';
    
    modal.classList.remove('hidden');
}

function closeDragModal() {
    document.getElementById('modal-drag-qty').classList.add('hidden');
    dragContext = { item: null, type: null };
}

function setupConfirmButton() {
    const confirmBtn = document.getElementById('confirm-drag-btn');
    if (confirmBtn) {
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        
        const finalConfirmBtn = document.getElementById('confirm-drag-btn');
        finalConfirmBtn.addEventListener('click', function() {
            if (!dragContext.item) {
                showToast('Tidak ada item yang dipilih', 'error');
                return;
            }
            
            const qty = parseInt(document.getElementById('drag-qty').value);
            if (isNaN(qty) || qty <= 0) {
                showToast('Jumlah harus lebih dari 0', 'error');
                return;
            }
            
            const itemIndex = items.findIndex(i => i.id === dragContext.item.id);
            
            if (itemIndex === -1) {
                showToast('Item tidak ditemukan', 'error');
                closeDragModal();
                return;
            }
            
            if (dragContext.type === 'keluar' && items[itemIndex].stock < qty) {
                showToast(`Stok tidak cukup! tersedia: ${items[itemIndex].stock} unit`, 'error');
                return;
            }
            
            const oldStock = items[itemIndex].stock;
            
            if (dragContext.type === 'masuk') {
                items[itemIndex].stock += qty;
                addTransaction(dragContext.item.name, 'masuk', qty, oldStock, items[itemIndex].stock);
                showToast(`✅ ${dragContext.item.name} +${qty} unit (stok: ${oldStock} → ${items[itemIndex].stock})`, 'success');
            } else {
                items[itemIndex].stock -= qty;
                addTransaction(dragContext.item.name, 'keluar', qty, oldStock, items[itemIndex].stock);
                showToast(`📤 ${dragContext.item.name} -${qty} unit (stok: ${oldStock} → ${items[itemIndex].stock})`, 'info');
            }
            
            saveToStorage();
            saveTransactionsToStorage();
            renderTable();
            updateStats();
            updateZoneCounters();
            renderTransactions();
            updateCategoryFilter();
            closeDragModal();
        });
    }
}

// ==================== TRANSACTION (DENGAN WAKTU) ====================
function addTransaction(itemName, type, quantity, oldStock, newStock) {
    const now = new Date();
    const transaction = {
        id: Date.now(), // ID OTOMATIS
        itemName: itemName,
        type: type,
        quantity: quantity,
        oldStock: oldStock,
        newStock: newStock,
        timestamp: now.toISOString(),
        date: now.toLocaleDateString('id-ID'),
        time: now.toLocaleTimeString('id-ID'),
        fullDateTime: `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID')}`
    };
    transactions.unshift(transaction);
    
    if (transactions.length > 100) {
        transactions = transactions.slice(0, 100);
    }
}

function getTodayTransactions(type) {
    const today = new Date().toLocaleDateString('id-ID');
    return transactions.filter(t => t.date === today && t.type === type);
}

// ==================== UPDATE STATISTIK ====================
function updateZoneCounters() {
    const todayMasuk = getTodayTransactions('masuk');
    const todayKeluar = getTodayTransactions('keluar');
    const totalMasukQty = todayMasuk.reduce((sum, t) => sum + t.quantity, 0);
    const totalKeluarQty = todayKeluar.reduce((sum, t) => sum + t.quantity, 0);
    
    const masukCounter = document.getElementById('masuk-counter');
    const keluarCounter = document.getElementById('keluar-counter');
    
    if (masukCounter) masukCounter.textContent = `${todayMasuk.length} transaksi (${totalMasukQty} unit) hari ini`;
    if (keluarCounter) keluarCounter.textContent = `${todayKeluar.length} transaksi (${totalKeluarQty} unit) hari ini`;
    
    document.getElementById('count-masuk').textContent = totalMasukQty;
    document.getElementById('count-keluar').textContent = totalKeluarQty;
}

function updateStats() {
    let totalStock = items.reduce((sum, item) => sum + item.stock, 0);
    document.getElementById('total-stok').textContent = totalStock;
    document.getElementById('total-transaksi').textContent = items.length;
    updateZoneCounters();
}

// ==================== DELETE ====================
function deleteItem(id) {
    const item = items.find(i => i.id === id);
    if (confirm(`Hapus item "${item?.name}"?`)) {
        items = items.filter(i => i.id !== id);
        saveToStorage();
        updateCategoryFilter();
        renderTable();
        updateStats();
        showToast(`Barang "${item?.name}" berhasil dihapus`, 'warning');
    }
}

function clearAllTransactions() {
    if (confirm('Hapus semua riwayat transaksi? Data ini tidak dapat dikembalikan!')) {
        transactions = [];
        saveTransactionsToStorage();
        renderTransactions();
        updateZoneCounters();
        showToast('Semua riwayat transaksi telah dihapus', 'warning');
    }
}

// ==================== LAPORAN ====================
function generateReport() {
    const reportType = document.getElementById('report-type').value;
    const period = document.getElementById('report-period').value;
    
    let filteredTransactions = [...transactions];
    const now = new Date();
    
    if (period === 'today') {
        const today = new Date().toLocaleDateString('id-ID');
        filteredTransactions = filteredTransactions.filter(t => t.date === today);
    } else if (period === 'week') {
        const weekAgo = new Date(now.setDate(now.getDate() - 7));
        filteredTransactions = filteredTransactions.filter(t => new Date(t.timestamp) >= weekAgo);
    } else if (period === 'month') {
        const monthAgo = new Date(now.setDate(now.getDate() - 30));
        filteredTransactions = filteredTransactions.filter(t => new Date(t.timestamp) >= monthAgo);
    }
    
    if (reportType !== 'all') {
        filteredTransactions = filteredTransactions.filter(t => t.type === reportType);
    }
    
    const totalTrans = filteredTransactions.length;
    const totalMasuk = filteredTransactions.filter(t => t.type === 'masuk').reduce((sum, t) => sum + t.quantity, 0);
    const totalKeluar = filteredTransactions.filter(t => t.type === 'keluar').reduce((sum, t) => sum + t.quantity, 0);
    const avgPerDay = totalTrans > 0 ? (totalMasuk + totalKeluar) / totalTrans : 0;
    
    document.getElementById('report-total-trans').textContent = totalTrans;
    document.getElementById('report-total-masuk').textContent = totalMasuk;
    document.getElementById('report-total-keluar').textContent = totalKeluar;
    document.getElementById('report-avg').textContent = avgPerDay.toFixed(1);
    
    const tbody = document.getElementById('report-list');
    tbody.innerHTML = '';
    
    if (filteredTransactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center p-6 md:p-8 text-gray-500 font-mono text-xs md:text-sm">
                    tidak ada data untuk periode yang dipilih
                </td>
            </tr>
        `;
        return;
    }
    
    filteredTransactions.forEach(trans => {
        const row = tbody.insertRow();
        const typeClass = trans.type === 'masuk' ? 'text-emerald-400' : 'text-rose-400';
        const typeText = trans.type === 'masuk' ? 'MASUK' : 'KELUAR';
        
        row.innerHTML = `
            <td class="p-2 md:p-3 text-gray-400 font-mono text-[10px] md:text-xs">${trans.date}</td>
            <td class="p-2 md:p-3 text-gray-400 font-mono text-[10px] md:text-xs">${trans.time}</td>
            <td class="p-2 md:p-3 text-white font-mono text-xs md:text-sm">${escapeHtml(trans.itemName)}</td>
            <td class="p-2 md:p-3 ${typeClass} font-mono text-[10px] md:text-xs font-bold">${typeText}</td>
            <td class="p-2 md:p-3 text-white font-mono text-xs md:text-sm">${trans.quantity} unit</td>
            <td class="p-2 md:p-3 text-gray-400 font-mono text-[10px] md:text-xs">${trans.oldStock} unit</td>
            <td class="p-2 md:p-3 text-cyan-400 font-mono text-[10px] md:text-xs">${trans.newStock} unit</td>
        `;
    });
}

function printReport() {
    const reportContent = document.getElementById('tab-report-content').cloneNode(true);
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Laporan Stock - Rahmy_Stock</title>
            <style>
                body {
                    font-family: 'Courier New', monospace;
                    padding: 20px;
                    background: white;
                }
                .header {
                    text-align: center;
                    margin-bottom: 30px;
                    border-bottom: 2px solid #333;
                    padding-bottom: 10px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }
                th, td {
                    border: 1px solid #ddd;
                    padding: 8px;
                    text-align: left;
                }
                th {
                    background-color: #f2f2f2;
                }
                .footer {
                    margin-top: 30px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>RAHMY_STOCK</h1>
                <p>Sistem Manajemen Inventaris</p>
                <p>Tanggal Laporan: ${new Date().toLocaleDateString('id-ID')}</p>
            </div>
            ${reportContent.querySelector('.lg\\:col-span-2').outerHTML}
            ${reportContent.querySelector('.overflow-x-auto').outerHTML}
            <div class="footer">
                <p>Dicetak pada: ${new Date().toLocaleString('id-ID')}</p>
                <p>© Rahmy_Stock - Sistem Manajemen Stok</p>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// ==================== STORAGE ====================
function saveToStorage() {
    localStorage.setItem('rahmy_stock_items', JSON.stringify(items));
}

function loadFromStorage() {
    const saved = localStorage.getItem('rahmy_stock_items');
    if (saved && JSON.parse(saved).length > 0) {
        items = JSON.parse(saved);
    } else {
        items = [
            { id: 1, name: 'MacBook Pro M3', category: 'Elektronik', stock: 12 },
            { id: 2, name: 'Mouse Logitech MX Master 3S', category: 'Peripheral', stock: 8 },
            { id: 3, name: 'Keyboard Keychron K2', category: 'Peripheral', stock: 15 },
            { id: 4, name: 'Monitor Dell U2723QE', category: 'Elektronik', stock: 5 }
        ];
        saveToStorage();
    }
}

function saveTransactionsToStorage() {
    localStorage.setItem('rahmy_stock_transactions', JSON.stringify(transactions));
}

function loadTransactionsFromStorage() {
    const saved = localStorage.getItem('rahmy_stock_transactions');
    if (saved) {
        transactions = JSON.parse(saved);
    } else {
        transactions = [];
    }
}

// ==================== UTILITIES ====================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast-notification');
    const bgColor = type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : type === 'warning' ? 'bg-yellow-500' : 'bg-cyan-500';
    toast.className = `toast-notification ${bgColor} text-white px-3 md:px-4 py-2 rounded-lg shadow-lg font-mono text-xs md:text-sm`;
    toast.textContent = message;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== INISIALISASI ====================
document.addEventListener('DOMContentLoaded', function() {
    setupDropZones();
    setupConfirmButton();
    
    // Event listener untuk search
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', filterItems);
    }
    
    // Event listener untuk filter kategori
    const categoryFilter = document.getElementById('filter-category');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterItems);
    }
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeDragModal();
            toggleModal(false);
        }
    });
    
    const dragModal = document.getElementById('modal-drag-qty');
    if (dragModal) {
        dragModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeDragModal();
            }
        });
    }
    
    const inputModal = document.getElementById('modal-input');
    if (inputModal) {
        inputModal.addEventListener('click', function(e) {
            if (e.target === this) {
                toggleModal(false);
            }
        });
    }
});