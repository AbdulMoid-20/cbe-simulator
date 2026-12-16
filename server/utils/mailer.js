// Development transport: logs mail. Replace with SMTP/SES in production.
module.exports.sendMail = async ({ to, subject, text }) => {
  console.log(`\n[mail] to=${to}\nsubject=${subject}\n${text}\n`);
};
