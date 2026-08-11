// Offline demo: proves DB storage + validation logic without TallyPrime.
// For the real assignment, remove this mock and run TallyPrime on port 9000.
const { initDatabase } = require('../database/init');
const tallyClient = require('../services/tallyClient');
const reportService = require('../services/reportService');
const validationService = require('../services/validationService');

const xml = (reportType) => `
<ENVELOPE>
  <HEADER><VERSION>1</VERSION><STATUS>1</STATUS></HEADER>
  <DSPACCNAME><DSPDISPNAME>Sales Accounts</DSPDISPNAME></DSPACCNAME>
  <DSPACCNAME><DSPDISPNAME>Purchase Accounts</DSPDISPNAME></DSPACCNAME>
  <DSPACCINFO><DSPCLCRAMT><DSPCLCRAMTA>150000.00</DSPCLCRAMTA></DSPCLCRAMT></DSPACCINFO>
  <DSPACCINFO><DSPCLDRAMT><DSPCLDRAMTA>-90000.00</DSPCLDRAMTA></DSPCLDRAMT></DSPACCINFO>
  <REPORTTYPE>${reportType}</REPORTTYPE>
</ENVELOPE>`;

(async () => {
  await initDatabase();
  const original = tallyClient.fetchAndExtract;
  tallyClient.fetchAndExtract = async (reportType) => ({
    rawXml: xml(reportType),
    values: reportType ? { 'Sales Accounts': 150000, 'Purchase Accounts': -90000 } : {}
  });

  const input = {
    company: 'Demo Company',
    period: 'this_month',
    reportTypes: ['Profit and Loss', 'Balance Sheet'],
  };
  console.log(JSON.stringify(await reportService.syncReports(input), null, 2));
  console.log(JSON.stringify(await validationService.validateReports({
    ...input, reportType: 'Profit and Loss'
  }), null, 2));

  tallyClient.fetchAndExtract = original;
})();
