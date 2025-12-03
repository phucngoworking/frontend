'use client';

/**
 * Staff Points Page - Earn and redeem points for customers
 */

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../../../lib/auth-context';
import { searchCustomers, findCustomerByNfc, earnPoints, redeemPoints } from '../../../../lib/api/staff';
import { CustomerWithDetails } from '../../../../lib/types';
import { showSuccess, showError, showWarning, showInfo } from '../../../../lib/ui/toast';
import { useOrderLookup } from '../../../../lib/hooks/useOrderLookup';
import OrderPreviewCard from '../../../components/order/OrderPreviewCard';

type SearchMode = 'PHONE' | 'NFC';

export default function StaffPointsPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [searchMode, setSearchMode] = useState<SearchMode>('PHONE');
  const [keyword, setKeyword] = useState('');
  const [nfcInput, setNfcInput] = useState('');
  const [searchResults, setSearchResults] = useState<CustomerWithDetails[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDetails | null>(null);
  const [mode, setMode] = useState<'earn' | 'redeem'>('earn');
  const [searching, setSearching] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Order lookup hook
  const {
    order,
    isLoading: isLoadingOrder,
    error: orderError,
    warnings: orderWarnings,
    lookupOrder,
    validateOrderWithCustomer,
    isOrderValidForPoints,
    clearOrder,
  } = useOrderLookup();

  // Order confirmation state
  const [orderConfirmed, setOrderConfirmed] = useState(false);

  // Form data
  const [amount, setAmount] = useState('');
  const [points, setPoints] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [description, setDescription] = useState('');

  // Track if auto-search has been executed to prevent double execution
  const hasAutoSearched = useRef(false);

  // Auto-search and open popup when phone parameter is present
  useEffect(() => {
    const phone = searchParams.get('phone');
    if (!phone || !phone.trim() || hasAutoSearched.current) return;
    
    // Store trimmed phone to use in async function
    const phoneNumber = phone.trim();
    
    // Mark as auto-searched to prevent duplicate execution
    hasAutoSearched.current = true;
    
    // Auto search and select customer
    async function autoSearch() {
      setSearching(true);
      try {
        const results = await searchCustomers(phoneNumber);
        const withCards = results.filter(r => r.card && r.card.status === 'ACTIVE');
        
        if (withCards.length > 0) {
          // Select first customer and open popup
          setSelectedCustomer(withCards[0]);
          setKeyword(phoneNumber);
          setMode('earn'); // Default to earn mode
          showSuccess(`Đã tìm thấy: ${withCards[0].user.fullName}`);
        } else {
          showInfo('Không tìm thấy khách hàng có thẻ hoạt động');
          setKeyword(phoneNumber);
        }
      } catch (error: any) {
        showError(error.message || 'Lỗi khi tìm kiếm');
      } finally {
        setSearching(false);
      }
    }
    autoSearch();
  }, [searchParams]); // Run when search params change

  async function handleSearch() {
    if (!keyword.trim()) return;

    setSearching(true);
    try {
      const results = await searchCustomers(keyword);
      // Filter only customers with cards
      const withCards = results.filter(r => r.card && r.card.status === 'ACTIVE');
      setSearchResults(withCards);
      if (withCards.length === 0) {
        showInfo('Không tìm thấy khách hàng có thẻ hoạt động');
      }
    } catch (error: any) {
      showError(error.message || 'Lỗi khi tìm kiếm');
    } finally {
      setSearching(false);
    }
  }

  function selectCustomer(customer: CustomerWithDetails) {
    setSelectedCustomer(customer);
    setSearchResults([]);
    setKeyword('');
    setNfcInput('');
  }

  async function handleSearchByNfc() {
    if (!nfcInput.trim()) {
      showWarning('Vui lòng quét thẻ hoặc nhập NFC UID / Alias');
      return;
    }

    setSearching(true);
    try {
      const result = await findCustomerByNfc(nfcInput.trim());
      
      if (!result) {
        showError('Không tìm thấy thẻ tương ứng với NFC UID / Alias này');
        return;
      }

      if (result.card?.status !== 'ACTIVE') {
        showError('Thẻ không ở trạng thái hoạt động');
        return;
      }

      // Select customer directly (no search results)
      setSelectedCustomer(result);
      setNfcInput('');
      showSuccess(`Đã tìm thấy: ${result.user.fullName}`);
    } catch (error: any) {
      showError(error.message || 'Lỗi khi tìm theo NFC UID');
    } finally {
      setSearching(false);
    }
  }

  async function handleSubmit() {
    if (!selectedCustomer?.card || !user?.branchId) return;

    if (mode === 'earn') {
      if (!amount || !points) {
        showWarning('Vui lòng nhập số tiền và số điểm');
        return;
      }

      setProcessing(true);
      try {
        await earnPoints({
          cardId: selectedCustomer.card.id,
          amount: parseFloat(amount),
          points: parseInt(points),
          sourceRef,
          description,
          staffId: user.id,
          branchId: user.branchId,
        });
        showSuccess(`Tích thành công ${parseInt(points).toLocaleString('vi-VN')} điểm!`);
        resetForm();
      } catch (error: any) {
        showError(error.message || 'Lỗi khi tích điểm');
      } finally {
        setProcessing(false);
      }
    } else {
      // Redeem
      if (!points) {
        showWarning('Vui lòng nhập số điểm cần sử dụng');
        return;
      }

      const pointsToRedeem = parseInt(points);
      if (pointsToRedeem > (selectedCustomer.pointBalance?.balance || 0)) {
        showError('Số dư điểm không đủ');
        return;
      }

      setProcessing(true);
      try {
        await redeemPoints({
          cardId: selectedCustomer.card.id,
          points: pointsToRedeem,
          sourceRef,
          description,
          staffId: user.id,
          branchId: user.branchId,
        });
        showSuccess(`Sử dụng thành công ${pointsToRedeem.toLocaleString('vi-VN')} điểm!`);
        resetForm();
      } catch (error: any) {
        showError(error.message || 'Lỗi khi sử dụng điểm');
      } finally {
        setProcessing(false);
      }
    }
  }

  function resetForm() {
    setSelectedCustomer(null);
    setAmount('');
    setPoints('');
    setSourceRef('');
    setDescription('');
    setKeyword('');
    setNfcInput('');
    clearOrder();
    setOrderConfirmed(false);
  }

  // Handle order lookup when Enter is pressed or button is clicked
  async function handleOrderLookup() {
    if (!sourceRef.trim()) {
      showWarning('Vui lòng nhập mã đơn hàng');
      return;
    }

    await lookupOrder(sourceRef);
    setOrderConfirmed(false); // Reset confirmation when new order is looked up
  }

  // Effect: Auto-fill amount and calculate points when order is loaded (for earn mode)
  useEffect(() => {
    if (order && mode === 'earn') {
      // Auto-fill amount from order
      setAmount(order.total_amount.toString());
      
      // Auto-calculate points: 1000 VND = 1 point
      const calculatedPoints = Math.floor(order.total_amount / 1000);
      setPoints(calculatedPoints.toString());
    }
  }, [order, mode]);

  // Effect: Clear order when mode changes
  useEffect(() => {
    clearOrder();
    setOrderConfirmed(false);
  }, [mode]);

  // Effect: Validate order against customer
  const customerMismatchWarnings = selectedCustomer && order 
    ? validateOrderWithCustomer(selectedCustomer) 
    : [];

  // Combined warnings
  const allWarnings = [...orderWarnings, ...customerMismatchWarnings];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tích điểm & Sử dụng điểm</h1>
        <p className="text-gray-600 mt-2">Quản lý giao dịch điểm thưởng cho khách hàng</p>
      </div>

      {/* Search Customer Section */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        {!selectedCustomer && (
          <div>
            {/* Search Mode Selector */}
            <div className="flex space-x-2 mb-4">
              <button
                onClick={() => setSearchMode('PHONE')}
                className={`flex-1 py-2 px-4 font-medium rounded-lg transition ${
                  searchMode === 'PHONE'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📱 Tìm theo SĐT
              </button>
              <button
                onClick={() => setSearchMode('NFC')}
                className={`flex-1 py-2 px-4 font-medium rounded-lg transition ${
                  searchMode === 'NFC'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                💳 Quét thẻ NFC / UID
              </button>
            </div>

            {/* Phone Search Mode */}
            {searchMode === 'PHONE' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tìm khách hàng (SĐT, Email, hoặc Alias)
                </label>
                <div className="flex gap-4">
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="Nhập số điện thoại, email hoặc alias..."
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <button
                    onClick={handleSearch}
                    disabled={searching}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                  >
                    {searching ? 'Đang tìm...' : 'Tìm kiếm'}
                  </button>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {searchResults.map((customer) => (
                      <div
                        key={customer.user.id}
                        onClick={() => selectCustomer(customer)}
                        className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{customer.user.fullName}</p>
                            <p className="text-sm text-gray-600">{customer.user.phone}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Số dư điểm</p>
                            <p className="text-lg font-bold text-green-600">
                              {(customer.pointBalance?.balance || 0).toLocaleString('vi-VN')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* NFC Search Mode */}
            {searchMode === 'NFC' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  NFC UID / Alias thẻ
                </label>
                <div className="flex gap-4">
                  <input
                    type="text"
                    value={nfcInput}
                    onChange={(e) => setNfcInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearchByNfc()}
                    placeholder="Quét thẻ hoặc nhập mã UID..."
                    className="flex-1 px-4 py-3 border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <button
                    onClick={handleSearchByNfc}
                    disabled={searching}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                  >
                    {searching ? 'Đang tìm...' : 'Tìm theo NFC'}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  💡 Nhân viên hãy chọn ô này, sau đó quét thẻ NFC. Mã UID sẽ được nhập tự động.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Selected Customer Info & Actions */}
        {selectedCustomer && (
          <div>
            {/* Customer Info */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-lg">{selectedCustomer.user.fullName}</p>
                  <p className="text-sm text-gray-600">{selectedCustomer.user.phone}</p>
                  <p className="text-sm text-gray-600">Thẻ: {selectedCustomer.card?.cardType?.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Số dư điểm hiện tại</p>
                  <p className="text-2xl font-bold text-green-600">
                    {(selectedCustomer.pointBalance?.balance || 0).toLocaleString('vi-VN')}
                  </p>
                </div>
                <button
                  onClick={resetForm}
                  className="ml-4 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition"
                >
                  Chọn khách khác
                </button>
              </div>
            </div>

            {/* Mode Selector - Only shown after customer is selected */}
            <div className="flex space-x-4 mb-6">
              <button
                onClick={() => setMode('earn')}
                className={`flex-1 py-3 px-6 font-semibold rounded-lg transition ${
                  mode === 'earn'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ➕ Tích điểm
              </button>
              <button
                onClick={() => setMode('redeem')}
                className={`flex-1 py-3 px-6 font-semibold rounded-lg transition ${
                  mode === 'redeem'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ➖ Sử dụng điểm
              </button>
            </div>
          </div>
        )}

        {/* Transaction Form */}
        {selectedCustomer && (
          <div className="space-y-4">
            {mode === 'earn' ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Số tiền mua hàng (VNĐ) *
                    </label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        // Auto calculate points: 1000 VND = 1 point
                        const calculatedPoints = Math.floor(parseFloat(e.target.value || '0') / 1000);
                        setPoints(calculatedPoints.toString());
                      }}
                      placeholder="100000"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Số điểm được tích *
                    </label>
                    <input
                      type="number"
                      value={points}
                      onChange={(e) => setPoints(e.target.value)}
                      placeholder="100"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                    />
                    <p className="text-xs text-gray-500 mt-1">Tự động: 1.000đ = 1 điểm</p>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Số điểm sử dụng *
                </label>
                <input
                  type="number"
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  max={selectedCustomer.pointBalance?.balance || 0}
                  placeholder="50"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Tối đa: {(selectedCustomer.pointBalance?.balance || 0).toLocaleString('vi-VN')} điểm
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mã đơn hàng / Tham chiếu
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sourceRef}
                  onChange={(e) => setSourceRef(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleOrderLookup()}
                  placeholder="DH12345"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  onClick={handleOrderLookup}
                  disabled={isLoadingOrder || !sourceRef.trim()}
                  className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {isLoadingOrder ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Đang kiểm tra...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span>Kiểm tra</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Nhập mã đơn hàng và bấm nút hoặc Enter để kiểm tra
              </p>

              {/* Order Error */}
              {orderError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-300 rounded-lg flex items-start space-x-2">
                  <svg className="w-5 h-5 text-red-600 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-red-800">{orderError}</p>
                  </div>
                </div>
              )}

              {/* Order Preview Card */}
              {order && (
                <>
                  <OrderPreviewCard 
                    order={order} 
                    warnings={allWarnings}
                  />

                  {/* Order Confirmation Checkbox */}
                  <div className="mt-4 p-4 bg-white border-2 border-blue-300 rounded-lg">
                    <label className="flex items-start space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={orderConfirmed}
                        onChange={(e) => setOrderConfirmed(e.target.checked)}
                        className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          Tôi xác nhận đây là đơn hàng đúng của khách này
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          Vui lòng kiểm tra kỹ thông tin đơn hàng và khách hàng trước khi xác nhận
                        </p>
                      </div>
                    </label>
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ghi chú
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Thêm ghi chú cho giao dịch..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={processing || !orderConfirmed}
              title={!orderConfirmed ? 'Vui lòng kiểm tra & xác nhận đơn hàng trước khi thực hiện' : ''}
              className={`w-full py-4 text-white font-bold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
                mode === 'earn'
                  ? 'bg-green-600 hover:bg-green-700 disabled:hover:bg-green-600'
                  : 'bg-orange-600 hover:bg-orange-700 disabled:hover:bg-orange-600'
              }`}
            >
              {processing 
                ? 'Đang xử lý...' 
                : !orderConfirmed 
                  ? '🔒 Vui lòng xác nhận đơn hàng trước'
                  : mode === 'earn' 
                    ? `Xác nhận tích ${points || 0} điểm` 
                    : `Xác nhận sử dụng ${points || 0} điểm`
              }
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

