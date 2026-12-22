import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0005_collaborationrequest_negotiation'),
    ]

    operations = [
        migrations.CreateModel(
            name='CollaborationPayment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('amount', models.DecimalField(decimal_places=2, help_text='Agreed price locked at payment time', max_digits=10)),
                ('currency', models.CharField(default='USD', max_length=3)),
                ('provider', models.CharField(default='demo', help_text='Payment rail identifier (e.g. demo, stripe)', max_length=32)),
                ('demo_reference', models.CharField(db_index=True, help_text='Unique reference shown in demo transaction history', max_length=64, unique=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('business', models.ForeignKey(help_text='Brand that paid (denormalized for transaction history queries)', on_delete=django.db.models.deletion.CASCADE, related_name='collaboration_payments', to='businesses.businessprofile')),
                ('collaboration', models.OneToOneField(help_text='Accepted collaboration this payment is for', on_delete=django.db.models.deletion.CASCADE, related_name='payment', to='businesses.collaborationrequest')),
            ],
            options={
                'verbose_name': 'Collaboration payment',
                'verbose_name_plural': 'Collaboration payments',
                'ordering': ['-created_at'],
            },
        ),
    ]
