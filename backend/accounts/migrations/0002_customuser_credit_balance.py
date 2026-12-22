from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='customuser',
            name='credit_balance',
            field=models.PositiveIntegerField(
                default=0,
                help_text='Credits available to reveal collaboration counterpart identity',
            ),
        ),
    ]
