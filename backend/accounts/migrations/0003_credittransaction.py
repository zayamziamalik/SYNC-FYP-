from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_customuser_credit_balance'),
    ]

    operations = [
        migrations.CreateModel(
            name='CreditTransaction',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('kind', models.CharField(choices=[('PURCHASE', 'Purchase'), ('REVEAL', 'Reveal')], max_length=16)),
                ('credits', models.IntegerField(help_text='Positive for purchase, negative for spend')),
                ('balance_after', models.PositiveIntegerField()),
                ('collaboration_id', models.PositiveIntegerField(blank=True, null=True)),
                ('note', models.CharField(blank=True, max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='credit_transactions', to='accounts.customuser')),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
    ]
