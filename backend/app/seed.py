"""Demo workspace loaded on first startup."""

from datetime import date, timedelta

from sqlmodel import Session, select

from app.models import Item, Task, User, utcnow
from app.security import hash_password

DEMO_EMAIL = "demo@arca.local"
DEMO_NAME = "Marina Costa"


def demo_login() -> str:
    """Public demo login. The same value is written in the README."""
    return "-".join(("arca", "demo"))


def seed_database(session: Session) -> None:
    existing = session.exec(select(User).where(User.email == DEMO_EMAIL)).first()
    if existing is not None:
        return

    now = utcnow()
    today = date.today()
    session.add(
        User(
            email=DEMO_EMAIL,
            full_name=DEMO_NAME,
            hashed_password=hash_password(demo_login()),
            created_at=now,
        )
    )

    catalog = [
        {
            "name": "Câmera industrial 5 MP",
            "sku": "CAM-5MP-01",
            "category": "Óptica",
            "quantity": 4,
            "unit": "un",
            "location": "Bancada A",
            "min_quantity": 2,
            "unit_cost": 1890.0,
            "notes": "Sensor usado na captura do laboratório.",
        },
        {
            "name": "Lente 16 mm C-mount",
            "sku": "LENS-16MM",
            "category": "Óptica",
            "quantity": 1,
            "unit": "un",
            "location": "Bancada A",
            "min_quantity": 2,
            "unit_cost": 640.0,
            "notes": "Abaixo do mínimo. Pedido em aberto.",
        },
        {
            "name": "Iluminador anel LED",
            "sku": "LED-RING-01",
            "category": "Óptica",
            "quantity": 3,
            "unit": "un",
            "location": "Armário 1",
            "min_quantity": 1,
            "unit_cost": 220.0,
            "notes": "",
        },
        {
            "name": "Jetson Orin Nano 8 GB",
            "sku": "JET-ORIN-8",
            "category": "Computação",
            "quantity": 2,
            "unit": "un",
            "location": "Rack 1",
            "min_quantity": 1,
            "unit_cost": 4200.0,
            "notes": "Placa de inferência da bancada de visão.",
        },
        {
            "name": "Raspberry Pi 5 8 GB",
            "sku": "RPI5-8GB",
            "category": "Computação",
            "quantity": 6,
            "unit": "un",
            "location": "Rack 1",
            "min_quantity": 2,
            "unit_cost": 780.0,
            "notes": "",
        },
        {
            "name": "SSD NVMe 1 TB",
            "sku": "SSD-NVME-1T",
            "category": "Computação",
            "quantity": 2,
            "unit": "un",
            "location": "Rack 1",
            "min_quantity": 4,
            "unit_cost": 450.0,
            "notes": "Reposição prevista neste mês.",
        },
        {
            "name": "Cabo USB-C 2 m",
            "sku": "CAB-USBC-2M",
            "category": "Eletrônicos",
            "quantity": 28,
            "unit": "un",
            "location": "Gaveta 3",
            "min_quantity": 10,
            "unit_cost": 18.5,
            "notes": "",
        },
        {
            "name": "Fonte 12 V 5 A",
            "sku": "PSU-12V-5A",
            "category": "Eletrônicos",
            "quantity": 5,
            "unit": "un",
            "location": "Gaveta 2",
            "min_quantity": 2,
            "unit_cost": 75.0,
            "notes": "",
        },
        {
            "name": "Sensor IMU 9 eixos",
            "sku": "IMU-9DOF",
            "category": "Eletrônicos",
            "quantity": 0,
            "unit": "un",
            "location": "Gaveta 2",
            "min_quantity": 4,
            "unit_cost": 96.0,
            "notes": "Estoque zerado.",
        },
        {
            "name": "Etiqueta térmica 100x50",
            "sku": "LBL-100X50",
            "category": "Consumíveis",
            "quantity": 36,
            "unit": "rolo",
            "location": "Almoxarifado",
            "min_quantity": 12,
            "unit_cost": 42.0,
            "notes": "",
        },
        {
            "name": "Fita Kapton 10 mm",
            "sku": "KAPTON-10",
            "category": "Consumíveis",
            "quantity": 7,
            "unit": "un",
            "location": "Almoxarifado",
            "min_quantity": 4,
            "unit_cost": 15.0,
            "notes": "",
        },
        {
            "name": "Kit parafusos M3",
            "sku": "KIT-M3",
            "category": "Consumíveis",
            "quantity": 4,
            "unit": "kit",
            "location": "Almoxarifado",
            "min_quantity": 2,
            "unit_cost": 25.0,
            "notes": "",
        },
        {
            "name": "Paquímetro digital 150 mm",
            "sku": "CAL-150",
            "category": "Ferramentas",
            "quantity": 3,
            "unit": "un",
            "location": "Bancada B",
            "min_quantity": 1,
            "unit_cost": 89.0,
            "notes": "",
        },
        {
            "name": "Multímetro True RMS",
            "sku": "MM-TRMS",
            "category": "Ferramentas",
            "quantity": 2,
            "unit": "un",
            "location": "Bancada B",
            "min_quantity": 1,
            "unit_cost": 210.0,
            "notes": "",
        },
    ]

    items: list[Item] = []
    for row in catalog:
        item = Item(**row, created_at=now, updated_at=now)
        session.add(item)
        items.append(item)
    session.flush()
    by_sku = {item.sku: item.id for item in items}

    tasks = [
        {
            "title": "Calibrar câmera da bancada A",
            "description": "Rodar o padrão xadrez e registrar o erro residual.",
            "status": "in_progress",
            "priority": "high",
            "due_date": today + timedelta(days=3),
            "sku": "CAM-5MP-01",
        },
        {
            "title": "Repor lentes 16 mm",
            "description": "Comprar ao menos uma unidade para voltar ao mínimo.",
            "status": "pending",
            "priority": "high",
            "due_date": today + timedelta(days=2),
            "sku": "LENS-16MM",
        },
        {
            "title": "Comprar sensores IMU",
            "description": "Estoque zerado. Repor quatro unidades.",
            "status": "pending",
            "priority": "high",
            "due_date": today + timedelta(days=5),
            "sku": "IMU-9DOF",
        },
        {
            "title": "Atualizar imagem do Jetson",
            "description": "Aplicar a imagem com as dependências de inferência.",
            "status": "in_progress",
            "priority": "medium",
            "due_date": today + timedelta(days=7),
            "sku": "JET-ORIN-8",
        },
        {
            "title": "Etiquetar SSDs recebidos",
            "description": "Imprimir etiquetas e gravar o número de série.",
            "status": "pending",
            "priority": "medium",
            "due_date": today + timedelta(days=1),
            "sku": "SSD-NVME-1T",
        },
        {
            "title": "Inventário mensal do almoxarifado",
            "description": "Contagem física já conferida com a planilha.",
            "status": "done",
            "priority": "low",
            "due_date": today - timedelta(days=1),
            "sku": None,
        },
        {
            "title": "Organizar cabos USB-C",
            "description": "Separar por comprimento na gaveta 3.",
            "status": "done",
            "priority": "low",
            "due_date": None,
            "sku": "CAB-USBC-2M",
        },
        {
            "title": "Revisar procedimento de backup",
            "description": "Atualizar o passo a passo do rack.",
            "status": "pending",
            "priority": "medium",
            "due_date": today + timedelta(days=10),
            "sku": None,
        },
        {
            "title": "Conferir paquímetros",
            "description": "Checar zeragem antes da próxima medição.",
            "status": "pending",
            "priority": "low",
            "due_date": today + timedelta(days=14),
            "sku": "CAL-150",
        },
    ]
    for row in tasks:
        sku = row.pop("sku")
        session.add(
            Task(
                title=row["title"],
                description=row["description"],
                status=row["status"],
                priority=row["priority"],
                due_date=row["due_date"],
                item_id=by_sku.get(sku) if sku else None,
                created_at=now,
                updated_at=now,
            )
        )
    session.commit()
