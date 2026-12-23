# names of concepts taught in another lecture -> concept id. Value = "LL title-prefix" or an id; None = taught in no lecture
# run inside the work folder, after mkconcepts.py
import json,sys,glob
T=[l.split('\t') for l in open('concepts.tsv').read().splitlines()]
M={
"ACB|Adjusted Present Value (APV) method":"02 Adjusted Present Value (APV)","ACB|Adjusted present value":"02 Adjusted Present Value (APV)",
"ACB|Capital gains tax on sale of assets at project end":"02 Tax effect on sale of asset","ACB|Cash flows in capital budgeting (profit after tax plus depreciation)":"02 NPV step 2",
"ACB|Expected NPV using probabilities":"02 Statistical technique: expected NPV","ACB|Expected value using probabilities":"02 Statistical technique: expected NPV",
"ACB|Inflation in capital budgeting":"02 Cash flows and discount rate must be nominal","ACB|Net present value":"02 Idea of NPV","ACB|Net present value method":"02 Idea of NPV",
"ACB|Project cash flows after tax (firm cash flows)":"02 NPV step 2","ACB|Real and nominal rates (inflation in capital budgeting)":"02 Converting a real discount rate",
"ACB|Replacement decisions":"02 Replace now or not","ACB|Standard deviation of NPV with independent cash flows":"02 Perfectly independent cash flows (case 2)",
"ACB|Terminal value of perpetual cash flows":"03 PV of a perpetual cash flow growing",
"BV|Dividend growth method":"05 Dividend growth model","BV|Earnings capitalisation method":"05 Earnings capitalisation method","BV|Economic value added (EVA)":"05 Economic value added (EVA)",
"BV|Enterprise value and EV/EBITDA multiple":"05 EBITDA multiple method","BV|Free Cash Flow to Equity (FCFE) valuation":"05 FCFE method step 1","BV|Free cash flow to equity (FCFE)":"05 FCFE method step 1",
"BV|Free cash flow to firm":"05 FCFF method: meaning","BV|Free cash flow to firm (FCFF) and WACC":"05 FCFF step 2","BV|Implied growth rate from market price (reverse valuation)":"13 Finding the perpetual growth rate backwards",
"BV|NOPAT with non-cash adjustments":"05 EVA: adjusted NOPAT","BV|Net asset value method":"05 Net asset value (book value)","BV|Proxy beta, ungearing and regearing":"08 Equity beta of an unlisted company",
"BV|Relative valuation using EBITDA multiple (enterprise value)":"05 EBITDA multiple method",
"DER|Binomial model risk neutral approach":"01 Single period binomial model","DER|Black-Scholes option pricing model":"01 Black-Scholes model","DER|Hedging portfolio beta with index futures":"01 Beta and Step 2",
"DER|Hedging with index futures (beta)":"01 Beta and Step 2","DER|Put-call parity":"18 Put call parity theory","DER|Theoretical futures price (cost of carry)":"01 Theoretical (fair) price of a future",
"FX|Bid and ask rates":"10 Bid rate and offer","FX|Cancellation of forward contracts":"10 Exchange difference (cancellation","FX|Currency swap":"13 Currency swap","FX|Forward cover (hedging foreign currency exposure)":"10 Forward contract as a hedge",
"FX|Forward premium and discount":"10 Forward premium and discount","FX|Hedging currency risk":"10 Forward contract as a hedge","FX|Interest rate parity and choosing the currency of borrowing":"10 Where to borrow when interest rates and",
"FX|Interest rate parity forward rate":"10 Interest Rate Parity","FX|Money market hedging":"10 Money market hedge","FX|Non-deliverable forward settlement":None,"FX|Purchasing power parity exchange rate":"10 Purchasing Power Parity",
"FX|Roll-over of forward contracts":"16 Rollover of forward","FX|Two point and cross rate arbitrage":"10 Arbitrage and two-point",
"GEN|Capital adequacy ratio (given in the question)":None,"GEN|Gross NPA ratio (given in the question)":"04 Exchange ratio on a negative parameter","GEN|Turnover ratios":"03 Debt, equity and turnover ratios",
"IFM|International capital budgeting":"12 IFM is other chapters","IFM|International capital budgeting (home and foreign currency approaches)":"12 IFM is other chapters","IFM|International capital budgeting from the parent's view":"12 IFM is other chapters",
"IRR|Forward rate agreement (FRA) settlement":"07 FRA final settlement","IRR|Forward rate agreement settlement":"07 FRA final settlement","IRR|Hedging with FRA and interest rate futures":"07 Interest rate derivatives and the hedging",
"IRR|Interest rate caps and floors":"07 Cap and floor are options","IRR|Interest rate caps, floors and collars":"07 Interest rate collar","IRR|Interest rate futures pricing and hedging":"07 IRF on a zero coupon bond",
"IRR|Interest rate swap":"07 Meaning of an interest rate swap","IRR|Modified duration and bond price change":"03 Volatility (modified duration)","IRR|Overnight index swap":"07 Plain vanilla Overnight Index Swap",
"MF|Annualised yield and NAV with dividend reinvestment":"06 HPR under dividend reinvestment","MF|Annualised yield and holding period in days":"06 Annual return (annualised","MF|Closed-ended fund premium or discount to NAV":"16 Buying and selling price of close ended",
"MF|Closing cash balance of a mutual fund":"06 Closing cash balance when","MF|Dividend reinvestment and bonus plans":"06 Dividend reinvestment, bonus","MF|Dividend reinvestment plan":"06 Dividend reinvestment, bonus",
"MF|Entry load and exit load":"06 Using the issue and repurchase price","MF|Net asset value of a mutual fund":"06 Calculation of NAV","MF|Types of mutual fund schemes (equity, debt, gilt)":"06 Classification by investment portfolio",
"MNA|Demerger and corporate restructuring":"04 Meaning of demerger","MNA|Forms of corporate restructuring including spin-off":"04 Meaning of corporate restructuring","MNA|Share exchange ratio":"04 Exchange (swap) ratio",
"MNA|Swap ratio on weighted EPS, book value and market price":"04 Weighted exchange ratio","MNA|Synergy gain in a merger":"04 Post-merger MPS without a P/E","MNA|Takeover defence tactics":"18 Divestiture, crown jewels","MNA|Valuation of target company (P/E and dividend based, synergy)":"04 Value of acquisition",
"PM|Arbitrage Pricing Theory":"08 APT model","PM|Asset beta":"08 Asset beta, equity beta","PM|Asset beta (ungearing and regearing beta)":"08 Asset beta formula","PM|Beta of a security":"08 Meaning of beta","PM|CAPM":"08 CAPM equation","PM|Capital Asset Pricing Model (CAPM)":"08 CAPM equation",
"PM|Coefficient of determination":"08 Coefficient of determination","PM|Correlation coefficient":"08 Correlation coefficient (r)","PM|Expected return of a security and a portfolio":"08 Expected return of a portfolio","PM|Geometric mean return":"16 Annual return on geometric mean",
"PM|Jensen's alpha":"08 Jensen alpha","PM|Portfolio beta":"08 Required return and beta of a portfolio","PM|Portfolio beta with market value weights":"08 Which weights to use","PM|Portfolio performance measures (Sharpe, Treynor, Jensen alpha)":"08 Portfolio evaluation and the Sharpe",
"PM|Portfolio return (weighted average)":"08 Expected return of a portfolio","PM|Portfolio standard deviation":"08 Portfolio variance and σ for two","PM|Portfolio variance of two securities":"08 Portfolio variance and σ for two","PM|Security Market Line":"08 Security Market Line",
"PM|Sharpe ratio, Treynor ratio and beta":"08 Portfolio evaluation and the Sharpe","PM|Sharpe single index model":"08 Single index model","PM|Standard deviation":"08 Variance and standard deviation from past","PM|Standard deviation and variance":"08 Variance and standard deviation from past",
"PM|Standard deviation and variance of security returns":"08 Variance and standard deviation from past","PM|Standard deviation with probabilities":"08 Future data with probabilities","PM|Systematic and unsystematic risk (Sharpe single index model)":"08 Single index model",
"PM|Treynor ratio":"08 Treynor ratio","PM|Two security portfolio standard deviation":"08 Portfolio variance and σ for two","PM|Variance and covariance from probabilities":"08 Covariance: meaning",
"RSK|Relative Strength Index (RSI)":"16 RSI: meaning","RSK|Value at Risk (VaR)":"09 Value at Risk: meaning","RSK|Value at Risk calculation":"09 VaR of an individual",
"SEC|Bond duration (Macaulay duration)":"03 Macaulay's duration","SEC|Bond immunisation":"03 Bond immunisation","SEC|Bond refunding initial outlay":"03 Step 1: initial cash outflow of refunding","SEC|Bond valuation (intrinsic value and YTM)":"03 Value of a redeemable bond",
"SEC|Bond valuation at yield to maturity":"03 Current yield and YTM of a redeemable","SEC|Bond volatility (modified duration)":"03 Volatility (modified duration)","SEC|Clean price and dirty price of a bond":"03 Repo: first leg","SEC|Convertible securities (conversion value, premium, downside risk)":"03 Conversion ratio",
"SEC|Cost of equity by CAPM":"03 Required / expected return on a security using CAPM","SEC|Dividend discount model (constant growth)":"03 Constant growth dividend model","SEC|Dividend discount model (multi-stage growth)":"03 Two-stage","SEC|Dividend discount model with terminal value":"03 Two-stage",
"SEC|Dividend growth (Gordon) model":"03 Constant growth dividend model","SEC|Dividend growth model (Gordon)":"03 Constant growth dividend model","SEC|Dividend growth model (constant growth)":"03 Constant growth dividend model","SEC|Effective cost of money market borrowing":"03 Cost of funds of commercial",
"SEC|External fund requirement":"03 External fund requirement","SEC|External funding requirement":"03 External fund requirement","SEC|Intrinsic value of a share":"03 Buy or sell decision","SEC|Macaulay duration and immunisation":"03 Bond immunisation","SEC|Macaulay duration of a bond":"03 Macaulay's duration",
"SEC|Multi-stage growth and terminal value":"03 Uneven cash flows followed by constantly","SEC|Price and yield relationship of bonds":"07 Coupon bond price falls","SEC|Repo and reverse repo transactions":"03 Repo: first leg","SEC|Repo transaction and tri-party repo":"03 Repo: first leg",
"SEC|Sustainable growth rate (g = b × r)":"13 Sustainable growth rate","SEC|Terminal value (Gordon growth model)":"03 Uneven cash flows followed by constantly",
"SFP|Financial leverage":"05 Finding EBIT when","STF|Startup valuation methods":"05 Startups: meaning","FX|Converting foreign currency cash flows at forward rates":"10 Spot rate and forward rate","SEC|Gordon growth model and terminal value":"03 Uneven cash flows followed by constantly","PM|Capital asset pricing model and over/under valuation":"08 Over-valued, under-valued","RSK|Elliott Wave Theory":"18 Elliott wave theory","STF|Venture capital":"11 Meaning of venture capital fund"}
out={}
for k,v in M.items():
    if v is None: print('NONE',k);continue
    if v[0]=='?':
        print('SEARCH',k,[t for t in T if any(w in t[2].lower() for w in v[1:].split('|'))][:12]);continue
    n,p=v[:2],v[3:];h=[t for t in T if t[0][:2]==n and t[2].startswith(p)]
    if len(h)!=1:print('BAD',k,v,h[:3])
    else:out['EXT:'+k]=h[0][0]
ext={c for f in glob.glob('out/[01][0-9].jsonl') for l in open(f) if l.strip() for s in json.loads(l).get('steps',[]) for c in s.get('concepts',[]) if c.startswith('EXT:')};print('not mapped:',sorted(ext-set(out)));json.dump(out,open('extmap.json','w'),ensure_ascii=False,indent=0);print(len(out))
