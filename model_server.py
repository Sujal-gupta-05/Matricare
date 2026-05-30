"""
MatriCare — Model Server
========================
Runs on port 5001. The main Node/Express app proxies /predict requests here.

Run with:  python3 model_server.py
"""
import sys, subprocess

REQUIRED = {"flask": "flask", "joblib": "joblib", "pandas": "pandas", "sklearn": "scikit-learn"}
for module, package in REQUIRED.items():
    try:
        __import__(module)
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package, "--quiet"])

from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib, pandas as pd, warnings, os

warnings.filterwarnings("ignore")

app = Flask(__name__)
CORS(app)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "random_forest_model.pkl")
model = joblib.load(MODEL_PATH)

FEATURES = ['Age','G','P','L','A','D','SystolicBP','DiastolicBP','RBS','BodyTemp','HeartRate','HB','HBA1C','RR']

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    try:
        row = {f: [float(data[f])] for f in FEATURES}
        df  = pd.DataFrame(row)
        pred = model.predict(df)[0]
        prob = model.predict_proba(df)[0].tolist()
        return jsonify({
            'prediction':  int(pred),
            'label':       'High Risk' if pred == 1.0 else 'No Risk',
            'probability': {
                'no_risk':   round(prob[0]*100, 1),
                'high_risk': round(prob[1]*100, 1),
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    print("\n✅ MatriCare Model Server running on http://127.0.0.1:5001")
    print("   Keep this running alongside your Node app.\n")
    app.run(port=5001, debug=False)
