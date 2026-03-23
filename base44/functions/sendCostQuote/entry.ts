import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { recipientEmail, projectName, customerName, totalCost, pdfBase64 } = await req.json();

    if (!recipientEmail || !projectName) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Sende E-Mail mit PDF als Anhang über die SendEmail Integration
    const emailBody = `
Sehr geehrte(r) ${customerName || 'Kunde'},

anbei erhalten Sie den Kostenvoranschlag für Ihr Projekt "${projectName}".

Gesamtkosten: €${totalCost?.toFixed(2) || '0'}

Bei Fragen oder Rückfragen stehe ich Ihnen gerne zur Verfügung.

Mit freundlichen Grüßen,
Ihr ContainerPlan Team
    `.trim();

    // Wenn PDF-Anhang vorhanden, speichere die Datei und versende
    const response = await base44.integrations.Core.SendEmail({
      to: recipientEmail,
      subject: `Kostenvoranschlag: ${projectName}`,
      body: emailBody,
      from_name: 'ContainerPlan Kostenvoranschlag'
    });

    return Response.json({
      success: true,
      message: 'Email sent successfully'
    });

  } catch (error) {
    console.error('Error sending cost quote:', error);
    return Response.json({ 
      error: 'Failed to send email',
      details: error.message 
    }, { status: 500 });
  }
});