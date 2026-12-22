from decimal import Decimal

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0006_collaborationpayment'),
    ]

    operations = [
        migrations.AddField(
            model_name='collaborationpayment',
            name='influencer_payout_amount',
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal('0.00'),
                help_text='Net amount released to influencer',
                max_digits=10,
            ),
        ),
        migrations.AddField(
            model_name='collaborationpayment',
            name='platform_fee_amount',
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal('0.00'),
                help_text='Fee retained by platform at release',
                max_digits=10,
            ),
        ),
        migrations.AddField(
            model_name='collaborationpayment',
            name='platform_fee_rate',
            field=models.DecimalField(
                decimal_places=4,
                default=Decimal('0.1000'),
                help_text='Fee rate charged by platform (e.g. 0.10 = 10%)',
                max_digits=5,
            ),
        ),
        migrations.AddField(
            model_name='collaborationpayment',
            name='released_at',
            field=models.DateTimeField(
                blank=True,
                help_text='Timestamp when admin released payout',
                null=True,
            ),
        ),
        migrations.AddField(
            model_name='collaborationpayment',
            name='released_by_admin',
            field=models.CharField(
                blank=True,
                help_text='Admin actor label for payout release audit trail',
                max_length=64,
            ),
        ),
        migrations.AddField(
            model_name='collaborationpayment',
            name='status',
            field=models.CharField(
                choices=[('HELD', 'Held by platform'), ('RELEASED', 'Released to influencer')],
                db_index=True,
                default='HELD',
                help_text='Escrow state: held until admin releases payout',
                max_length=12,
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='business_marked_complete',
            field=models.BooleanField(
                default=False,
                help_text='Brand marked collaboration work as completed',
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='completed_at',
            field=models.DateTimeField(
                blank=True,
                help_text='Set when both business and influencer have marked completion',
                null=True,
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='influencer_marked_complete',
            field=models.BooleanField(
                default=False,
                help_text='Creator marked collaboration work as completed',
            ),
        ),
    ]
