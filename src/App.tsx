import { useEffect, useState } from 'react'
import './App.css'
import toast, { Toaster } from 'react-hot-toast'

import {
  createInstance,
  createPollingProjectConfigManager,
  createBatchEventProcessor,
} from '@optimizely/optimizely-sdk'

const sprintf = (format: string, ...args: any[]) => {
  let i = 0;
  return format.replace(/%d|%s/g, () => args[i++]);
};

function App() {
  const [ready, setReady] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [count, setCount] = useState(0);

  const [optimizely] = useState(() => {
    const pollingProjectConfigManager = createPollingProjectConfigManager({
      sdkKey: 'V7S5hWrscThmFyuSPCPsd',
    })

    const eventProcessor = createBatchEventProcessor({
      flushInterval: 5000, // Flush events every 5 seconds
      batchSize: 10, // Flush when there are 10 events
    })

    return createInstance({
      projectConfigManager: pollingProjectConfigManager,
      eventProcessor,
    });
  });

  useEffect(() => {
    let done = false;

    optimizely.onReady().then(() => {
      if (done) return;
      setReady(true);
      console.log('Optimizely SDK is ready');
    }).catch((error) => {
      if (done) return;
      setError(error);
      console.error('Error initializing Optimizely SDK:', error);
    });
    return () => {
      done = true;
      optimizely.close();
    }
  }, [optimizely]);

  const handleCountClick = () => {
    setCount((count) => count + 1);
  };

  const getDiscount = () => {
    if (!ready) {
      return null;
    }
    const userContext = optimizely.createUserContext(`user-${count}`);
    const decision = userContext.decide('discount');
    return {
      value: decision.variables.discount_amount as number,
      text: decision.variables.discount_text as string,
    }
  }

  const discount = getDiscount();

  const basePrice = 150;
  // discount is in percentage, so calculate the discounted price
  const discountedPrice = discount ? basePrice * (1 - discount.value / 100) : basePrice;

  const handlePurchase = () => {
    toast.success(`user-${count} purchased at $${discountedPrice.toFixed(2)}. Conversion event sent`);
    optimizely.track('purchase_value', `user-${count}`, {
      value: discountedPrice,
    });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <Toaster position="top-right" />
      <h1 style={{ marginBottom: '30px', fontSize: '2.5em' }}>User Discount Portal</h1>

      {error && (
        <div style={{
          color: '#fff',
          backgroundColor: '#dc3545',
          padding: '15px 20px',
          borderRadius: '8px',
          margin: '0 0 20px 0',
          maxWidth: '500px'
        }}>
          <strong>Error:</strong> {error.message}
        </div>
      )}

      <div style={{
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '40px',
        minWidth: '400px',
        textAlign: 'center',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}>
        <button
          id={'inc'}
          onClick={handleCountClick}
          disabled={!ready}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: ready ? '#646cff' : '#555',
            color: '#fff',
            cursor: ready ? 'pointer' : 'not-allowed',
            transition: 'all 0.3s',
            marginBottom: '20px'
          }}
        >
          Increment User ID
        </button>

        {ready && (
          <>
            {discount && (
              <p style={{
                fontSize: '18px',
                marginBottom: '20px',
                color: '#4ade80',
                fontWeight: '500'
              }}>
                {`hello user-${count}, ${sprintf(discount.text, discount.value)}`}
              </p>
            )}

            <p style={{
              fontSize: '24px',
              marginBottom: '25px',
              fontWeight: '600'
            }}>
              Purchase for{' '}
              {discount && discount.value > 0 ? (
                <>
                  <span style={{
                    textDecoration: 'line-through',
                    color: '#888',
                    fontSize: '18px'
                  }}>
                    ${basePrice}
                  </span>
                  {' '}
                  <span style={{ color: '#4ade80' }}>
                    ${discountedPrice.toFixed(2)}
                  </span>
                </>
              ) : (
                <span>${basePrice}</span>
              )}
            </p>

            <button
              onClick={handlePurchase}
              style={{
                padding: '14px 32px',
                fontSize: '18px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#4ade80',
                color: '#000',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'all 0.3s',
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
              }}
            >
              Purchase
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default App
